const { ObjectId } = require("mongodb");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const createApp = require("../src/app");
const { createTestDb } = require("./testDb");
const { jwtSecret } = require("../src/config");

let app;
let cleanup;
let collections;

const sign = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      fullName: user.fullName
    },
    jwtSecret || "test_secret",
    { expiresIn: "1h" }
  );

const buyer = { _id: new ObjectId(), email: "buyer@example.com", role: "user", fullName: "Buyer" };
const other = { _id: new ObjectId(), email: "other@example.com", role: "user", fullName: "Other" };
const seller = { _id: new ObjectId(), email: "seller@example.com", role: "user", fullName: "Seller" };
const admin = { _id: new ObjectId(), email: "admin@example.com", role: "admin", fullName: "Admin" };

const shipping = {
  shippingName: "Buyer",
  shippingAddress: "12 Shelf Street",
  shippingCity: "Lahore",
  shippingPostalCode: "54000",
  shippingCountry: "Pakistan"
};

const seedBook = (overrides = {}) =>
  collections.books
    .insertOne({
      bookTitle: "Order Test Book",
      authorName: "Author",
      category: "Fiction",
      bookDescription: "A copy used by the order tests.",
      imageURL: "",
      price: 19.5,
      condition: "Good",
      status: "available",
      sellerId: String(seller._id),
      sellerEmail: seller.email,
      sellerName: seller.fullName,
      createdAt: new Date(),
      ...overrides
    })
    .then((result) => result.insertedId);

const createOrder = (bookId, token = sign(buyer), key = `order-key-${Math.random().toString(36).slice(2)}`) =>
  request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${token}`)
    .send({ bookId: String(bookId), idempotencyKey: key, ...shipping });

beforeAll(async () => {
  const db = await createTestDb();
  collections = db.collections;
  cleanup = db.cleanup;
  await collections.users.insertMany(
    [buyer, other, seller, admin].map((user) => ({
      _id: user._id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      passwordHash: "hash",
      emailVerified: true,
      tokenVersion: 0,
      createdAt: new Date()
    }))
  );
  app = createApp({ collections });
});

afterAll(async () => {
  await cleanup();
});

describe("orders", () => {
  test("creates a pending order and reserves the copy", async () => {
    const bookId = await seedBook();
    const response = await createOrder(bookId);

    expect(response.status).toBe(201);
    expect(response.body.order.status).toBe("pending");
    expect(response.body.order.amount).toBe(19.5);
    expect(response.body.idempotentReplay).toBe(false);

    const stored = await collections.books.findOne({ _id: bookId });
    expect(stored.status).toBe("reserved");
  });

  test("returns the same order for a repeated idempotency key", async () => {
    const bookId = await seedBook();
    const key = "repeatable-order-key";
    const first = await createOrder(bookId, sign(buyer), key);
    const second = await createOrder(bookId, sign(buyer), key);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.order.id).toBe(first.body.order.id);
    expect(second.body.idempotentReplay).toBe(true);
    expect(await collections.orders.countDocuments({ idempotencyKey: key })).toBe(1);
  });

  test("only one of two buyers can claim the same copy", async () => {
    const bookId = await seedBook();
    const responses = await Promise.all([
      createOrder(bookId, sign(buyer), "race-key-buyer"),
      createOrder(bookId, sign(other), "race-key-other")
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(await collections.orders.countDocuments({ bookId })).toBe(1);
    expect((await collections.books.findOne({ _id: bookId })).status).toBe("reserved");
  });

  test("cancelling a pending order releases the copy", async () => {
    const bookId = await seedBook();
    const created = await createOrder(bookId);

    const cancelled = await request(app)
      .post(`/api/orders/${created.body.order.id}/cancel`)
      .set("Authorization", `Bearer ${sign(buyer)}`)
      .send({});

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.order.status).toBe("cancelled");
    expect((await collections.books.findOne({ _id: bookId })).status).toBe("available");
  });

  test("seller can mark paid and fulfilled, then refund", async () => {
    const bookId = await seedBook();
    const created = await createOrder(bookId);

    const paid = await request(app)
      .post(`/api/orders/${created.body.order.id}/pay`)
      .set("Authorization", `Bearer ${sign(seller)}`)
      .send({});
    expect(paid.status).toBe(200);
    expect(paid.body.order.status).toBe("paid");
    expect((await collections.books.findOne({ _id: bookId })).status).toBe("sold");

    const fulfilled = await request(app)
      .post(`/api/orders/${created.body.order.id}/fulfill`)
      .set("Authorization", `Bearer ${sign(seller)}`)
      .send({});
    expect(fulfilled.status).toBe(200);
    expect(fulfilled.body.order.status).toBe("fulfilled");

    const refunded = await request(app)
      .post(`/api/orders/${created.body.order.id}/refund`)
      .set("Authorization", `Bearer ${sign(admin)}`)
      .send({ note: "Returned copy" });
    expect(refunded.status).toBe(200);
    expect(refunded.body.order.status).toBe("refunded");
    expect((await collections.books.findOne({ _id: bookId })).status).toBe("available");
  });

  test("buyers cannot pay or read another buyer's order", async () => {
    const bookId = await seedBook();
    const created = await createOrder(bookId);

    const pay = await request(app)
      .post(`/api/orders/${created.body.order.id}/pay`)
      .set("Authorization", `Bearer ${sign(other)}`)
      .send({});
    expect(pay.status).toBe(403);

    const read = await request(app)
      .get(`/api/orders/${created.body.order.id}`)
      .set("Authorization", `Bearer ${sign(other)}`);
    expect(read.status).toBe(403);

    const mine = await request(app)
      .get("/api/orders/mine")
      .set("Authorization", `Bearer ${sign(buyer)}`);
    expect(mine.body.orders.some((order) => order.id === created.body.order.id)).toBe(true);
  });

  test("a reserved copy cannot be deleted by its seller", async () => {
    const bookId = await seedBook();
    await createOrder(bookId);

    const removed = await request(app)
      .delete(`/api/books/${bookId}`)
      .set("Authorization", `Bearer ${sign(seller)}`);
    expect(removed.status).toBe(409);
  });

  test("a reserved copy carries an expiry and the sweeper cancels the pending order", async () => {
    const bookId = await seedBook();
    const created = await createOrder(bookId);
    expect(created.status).toBe(201);

    const reserved = await collections.books.findOne({ _id: bookId });
    expect(reserved.reservationExpiresAt).toBeInstanceOf(Date);

    await collections.books.updateOne(
      { _id: bookId },
      { $set: { reservationExpiresAt: new Date(Date.now() - 1000) } }
    );

    const { expireReservations } = require("../src/controllers/ordersController");
    const released = await expireReservations(collections);
    expect(released).toBe(1);

    const book = await collections.books.findOne({ _id: bookId });
    expect(book.status).toBe("available");
    expect(book.reservationExpiresAt).toBeUndefined();

    const order = await collections.orders.findOne({ bookId });
    expect(order.status).toBe("cancelled");
  });

  test("a paid order is not removed by the expiry sweeper", async () => {
    const bookId = await seedBook();
    const created = await createOrder(bookId);
    await request(app)
      .post(`/api/orders/${created.body.order.id}/pay`)
      .set("Authorization", `Bearer ${sign(seller)}`)
      .send({});

    await collections.books.updateOne(
      { _id: bookId },
      { $set: { reservationExpiresAt: new Date(Date.now() - 1000) } }
    );
    const { expireReservations } = require("../src/controllers/ordersController");
    await expireReservations(collections);

    const book = await collections.books.findOne({ _id: bookId });
    expect(book.status).toBe("sold");
  });
});
