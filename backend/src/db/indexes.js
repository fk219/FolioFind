async function ensureIndexes(collections) {
  await Promise.all([
    collections.books.createIndex({ status: 1, category: 1, createdAt: -1 }),
    collections.books.createIndex({ sellerId: 1, createdAt: -1 }),
    collections.books.createIndex({ status: 1, price: 1 }),
    collections.books.createIndex({ status: 1, reservationExpiresAt: 1 }),
    collections.inquiries.createIndex({ sellerId: 1, createdAt: -1 }),
    collections.orders.createIndex({ buyerId: 1, createdAt: -1 }),
    collections.orders.createIndex({ sellerId: 1, createdAt: -1 }),
    collections.orders.createIndex({ bookId: 1, status: 1 }),
    collections.orders.createIndex(
      { buyerId: 1, idempotencyKey: 1 },
      {
        unique: true,
        partialFilterExpression: { idempotencyKey: { $type: "string" } },
        name: "buyer_order_idempotency"
      }
    )
  ]);
}

module.exports = { ensureIndexes };
