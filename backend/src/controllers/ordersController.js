const { ObjectId } = require("mongodb");
const { reservationTtlMinutes } = require("../config");
const { withTransaction } = require("../db/transactions");

const ORDER_STATUSES = ["pending", "paid", "fulfilled", "cancelled", "refunded"];

function assertObjectId(id) {
  if (!ObjectId.isValid(id)) {
    const err = new Error("Invalid id");
    err.statusCode = 400;
    throw err;
  }
  return new ObjectId(id);
}

const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const serializeOrder = (order) => ({
  id: String(order._id),
  bookId: String(order.bookId),
  bookTitle: order.bookSnapshot?.bookTitle || "",
  bookAuthor: order.bookSnapshot?.authorName || "",
  bookImage: order.bookSnapshot?.imageURL || "",
  condition: order.bookSnapshot?.condition || "",
  amount: order.amount,
  status: order.status,
  buyerId: order.buyerId,
  buyerName: order.buyerName,
  buyerEmail: order.buyerEmail,
  sellerId: order.sellerId,
  sellerName: order.sellerName,
  shipping: order.shipping,
  note: order.note || "",
  history: order.history || [],
  createdAt: order.createdAt,
  updatedAt: order.updatedAt
});

async function findExisting(collections, buyerId, idempotencyKey) {
  return collections.orders.findOne({ buyerId, idempotencyKey });
}

const reservationWindow = () => {
  const minutes = Math.max(1, Number(reservationTtlMinutes) || 30);
  return minutes * 60 * 1000;
};

async function create(collections, payload, user) {
  const buyerId = String(user.id);
  const existing = await findExisting(collections, buyerId, payload.idempotencyKey);
  if (existing) return { order: serializeOrder(existing), idempotentReplay: true };

  const bookId = assertObjectId(payload.bookId);
  const book = await collections.books.findOne({ _id: bookId });
  if (!book) throw httpError(404, "Book not found");
  if (String(book.sellerId) === buyerId) throw httpError(400, "You cannot buy your own listing");
  if (book.status !== "available") throw httpError(409, "This copy is no longer available");

  const now = new Date();
  const reservationExpiresAt = new Date(now.getTime() + reservationWindow());

  let order;
  try {
    order = await withTransaction(collections.client, async (session) => {
      const options = session ? { session } : {};
      const reserved = await collections.books.findOneAndUpdate(
        { _id: bookId, status: "available" },
        {
          $set: {
            status: "reserved",
            reservedAt: now,
            reservedBy: buyerId,
            reservationExpiresAt,
            updatedAt: now
          }
        },
        { returnDocument: "after", ...options }
      );

      if (!reserved) {
        const replay = await findExisting(collections, buyerId, payload.idempotencyKey);
        if (replay) return { replay };
        throw httpError(409, "This copy was just claimed by another buyer");
      }

      const nextOrder = {
        bookId,
        bookSnapshot: {
          bookTitle: book.bookTitle,
          authorName: book.authorName,
          imageURL: book.imageURL,
          condition: book.condition,
          edition: book.edition || "",
          price: book.price
        },
        buyerId,
        buyerName: user.fullName || user.email,
        buyerEmail: user.email,
        sellerId: String(book.sellerId),
        sellerName: book.sellerName || "",
        amount: book.price,
        status: "pending",
        idempotencyKey: payload.idempotencyKey,
        shipping: {
          name: payload.shippingName,
          address: payload.shippingAddress,
          city: payload.shippingCity,
          postalCode: payload.shippingPostalCode,
          country: payload.shippingCountry,
          phone: payload.shippingPhone || ""
        },
        note: payload.note || "",
        history: [{ status: "pending", at: now, actor: buyerId }],
        createdAt: now,
        updatedAt: now
      };

      try {
        const result = await collections.orders.insertOne(nextOrder, options);
        nextOrder._id = result.insertedId;
        return { order: nextOrder };
      } catch (error) {
        if (!session) {
          await collections.books.updateOne(
            { _id: bookId, status: "reserved", reservedBy: buyerId },
            {
              $set: { status: "available", updatedAt: new Date() },
              $unset: { reservedAt: "", reservedBy: "", reservationExpiresAt: "" }
            }
          );
        }
        throw error;
      }
    });
  } catch (error) {
    if (error?.code === 11000) {
      const replay = await findExisting(collections, buyerId, payload.idempotencyKey);
      if (replay) return { order: serializeOrder(replay), idempotentReplay: true };
    }
    throw error;
  }

  if (order.replay) {
    return { order: serializeOrder(order.replay), idempotentReplay: true };
  }

  return { order: serializeOrder(order.order), idempotentReplay: false };
}

async function listMine(collections, userId) {
  const items = await collections.orders
    .find({ buyerId: String(userId) })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  return { orders: items.map(serializeOrder) };
}

async function listSeller(collections, userId) {
  const items = await collections.orders
    .find({ sellerId: String(userId) })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  return { orders: items.map(serializeOrder) };
}

async function getById(collections, id, user) {
  const _id = assertObjectId(id);
  const order = await collections.orders.findOne({ _id });
  if (!order) throw httpError(404, "Order not found");

  const userId = String(user.id);
  if (
    order.buyerId !== userId &&
    order.sellerId !== userId &&
    user.role !== "admin"
  ) {
    throw httpError(403, "Forbidden");
  }

  return { order: serializeOrder(order) };
}

async function transition(collections, id, user, { from, to, actorAllowed, bookStatus, releaseBook }) {
  const _id = assertObjectId(id);
  const userId = String(user.id);

  const updated = await withTransaction(collections.client, async (session) => {
    const options = session ? { session } : {};
    const order = await collections.orders.findOne({ _id }, options);
    if (!order) throw httpError(404, "Order not found");
    if (!actorAllowed(order, userId, user.role)) throw httpError(403, "Forbidden");
    if (!from.includes(order.status)) {
      throw httpError(409, `Order cannot move from ${order.status} to ${to}`);
    }

    const now = new Date();
    const next = await collections.orders.findOneAndUpdate(
      { _id, status: { $in: from } },
      {
        $set: { status: to, updatedAt: now },
        $push: { history: { status: to, at: now, actor: userId } }
      },
      { returnDocument: "after", ...options }
    );

    if (!next) throw httpError(409, "Order changed; refresh and try again");

    if (bookStatus) {
      const update = { $set: { status: bookStatus, updatedAt: now } };
      if (bookStatus === "sold" || bookStatus === "available") {
        update.$unset = { reservedAt: "", reservedBy: "", reservationExpiresAt: "" };
      }
      await collections.books.updateOne({ _id: order.bookId }, update, options);
    } else if (releaseBook) {
      await collections.books.updateOne(
        { _id: order.bookId, status: "reserved" },
        {
          $set: { status: "available", updatedAt: now },
          $unset: { reservedAt: "", reservedBy: "", reservationExpiresAt: "" }
        },
        options
      );
    }

    return next;
  });

  return { order: serializeOrder(updated) };
}

const sellerOrAdmin = (order, userId, role) =>
  order.sellerId === userId || role === "admin";

const buyerOrSellerOrAdmin = (order, userId, role) =>
  order.buyerId === userId || order.sellerId === userId || role === "admin";

const pay = (collections, id, user) =>
  transition(collections, id, user, {
    from: ["pending"],
    to: "paid",
    actorAllowed: sellerOrAdmin,
    bookStatus: "sold"
  });

const fulfill = (collections, id, user) =>
  transition(collections, id, user, {
    from: ["paid"],
    to: "fulfilled",
    actorAllowed: sellerOrAdmin
  });

const cancel = (collections, id, user) =>
  transition(collections, id, user, {
    from: ["pending"],
    to: "cancelled",
    actorAllowed: buyerOrSellerOrAdmin,
    releaseBook: true
  });

const refund = (collections, id, user) =>
  transition(collections, id, user, {
    from: ["paid", "fulfilled"],
    to: "refunded",
    actorAllowed: sellerOrAdmin,
    bookStatus: "available"
  });

/**
 * Release reservations that were never paid. The pending order is cancelled
 * in the same transaction as the book, so a sweeper crash cannot leave a live
 * order pointing at an available copy.
 */
async function expireReservations(collections, now = new Date()) {
  const expired = await collections.books
    .find({ status: "reserved", reservationExpiresAt: { $lte: now } })
    .project({ _id: 1 })
    .limit(100)
    .toArray();

  let released = 0;
  for (const row of expired) {
    const didRelease = await withTransaction(collections.client, async (session) => {
      const options = session ? { session } : {};
      const book = await collections.books.findOneAndUpdate(
        {
          _id: row._id,
          status: "reserved",
          reservationExpiresAt: { $lte: now }
        },
        {
          $set: { status: "available", updatedAt: now },
          $unset: { reservedAt: "", reservedBy: "", reservationExpiresAt: "" }
        },
        { returnDocument: "after", ...options }
      );

      if (!book) return false;

      await collections.orders.updateMany(
        { bookId: row._id, status: "pending" },
        {
          $set: { status: "cancelled", updatedAt: now },
          $push: { history: { status: "cancelled", at: now, actor: "system" } }
        },
        options
      );

      return true;
    });
    if (didRelease) released += 1;
  }

  return released;
}

module.exports = {
  ORDER_STATUSES,
  create,
  listMine,
  listSeller,
  getById,
  pay,
  fulfill,
  cancel,
  refund,
  expireReservations
};
