process.env.NODE_ENV = "test";
process.env.PORT = process.env.E2E_PORT || "5055";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "foliofind-e2e-secret-32-characters";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.ADMIN_EMAIL = "admin@example.com";
process.env.ADMIN_PASSWORD = "admin123";
process.env.DEMO_READER_EMAIL = "reader@foliofind.example";
process.env.DEMO_READER_PASSWORD = "FolioFind123!";
process.env.MONGOMS_STARTUP_TIMEOUT = "180000";

const { MongoMemoryServer } = require("mongodb-memory-server");

async function start() {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri("foliofind_e2e");

  // Require the app only after the environment points at the disposable
  // database, so config.js cannot pick up a developer's .env file.
  const createApp = require("../src/app");
  const { connectDb, getCollections } = require("../src/db/client");
  const { ensureIndexes } = require("../src/db/indexes");
  const {
    seedAdminIfNeeded,
    seedDemoReaderIfNeeded
  } = require("../src/controllers/authController");
  const { seedBooksIfNeeded } = require("../src/db/seeder");

  const client = await connectDb();
  const collections = getCollections(client);
  await ensureIndexes(collections);
  await seedAdminIfNeeded(collections);
  await seedDemoReaderIfNeeded(collections);
  await seedBooksIfNeeded(collections);

  const app = createApp({ collections });
  const server = app.listen(Number(process.env.PORT), () => {
    console.log(
      `E2E FolioFind API listening on http://localhost:${process.env.PORT}`
    );
  });

  const shutdown = async () => {
    server.close();
    await client.close().catch(() => undefined);
    await mongod.stop().catch(() => undefined);
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
