const { MongoClient } = require("mongodb");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.MONGOMS_STARTUP_TIMEOUT =
  process.env.MONGOMS_STARTUP_TIMEOUT || "120000";

async function createTestDb() {
  // Tests always use a disposable database. An explicit TEST_MONGO_URI can
  // point at a CI service, but the default is an in-process MongoDB so a
  // developer can never touch the Atlas database from a test run.
  let memoryServer = null;
  let uri = process.env.TEST_MONGO_URI;

  if (!uri) {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }

  const client = new MongoClient(uri);
  await client.connect();

  const randomSuffix = Math.random().toString(36).substring(7);
  const dbName = `BookInventoryTest_${randomSuffix}`;
  const db = client.db(dbName);

  const collections = {
    books: db.collection("Books"),
    users: db.collection("users"),
    inquiries: db.collection("inquiries"),
    orders: db.collection("orders"),
    client
  };

  const { ensureIndexes } = require("../src/db/indexes");
  await ensureIndexes(collections);

  async function cleanup() {
    try {
      await db.dropDatabase();
    } catch (error) {
      console.warn("Failed to drop test database:", error.message);
    }
    try {
      await client.close();
    } catch {}
    try {
      if (memoryServer) await memoryServer.stop();
    } catch {}
  }

  return { collections, cleanup };
}

module.exports = { createTestDb };
