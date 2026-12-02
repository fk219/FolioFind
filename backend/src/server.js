const createApp = require("./app");
const { connectDb, getCollections } = require("./db/client");
const { port } = require("./config");
const { seedAdminIfNeeded, seedDemoReaderIfNeeded } = require("./controllers/authController");
const { seedBooksIfNeeded } = require("./db/seeder");
const { ensureIndexes } = require("./db/indexes");

async function start() {
  const client = await connectDb();
  const collections = getCollections(client);
  await ensureIndexes(collections);
  await seedAdminIfNeeded(collections);
  await seedDemoReaderIfNeeded(collections);
  await seedBooksIfNeeded(collections);

  const app = createApp({ collections });
  app.listen(port, () => {
    process.stdout.write(`API listening on ${port}\n`);
  });
}

start().catch((err) => {
  process.stderr.write(`${err?.stack || err}\n`);
  process.exit(1);
});
