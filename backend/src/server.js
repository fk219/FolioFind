const createApp = require("./app");
const { connectDb, getCollections } = require("./db/client");
const { port } = require("./config");
const { seedAdminIfNeeded, seedDemoReaderIfNeeded } = require("./controllers/authController");
const { seedBooksIfNeeded } = require("./db/seeder");
const { ensureIndexes } = require("./db/indexes");
const { expireReservations } = require("./controllers/ordersController");

async function start() {
  const client = await connectDb();
  const collections = getCollections(client);
  await ensureIndexes(collections);
  await seedAdminIfNeeded(collections);
  await seedDemoReaderIfNeeded(collections);
  await seedBooksIfNeeded(collections);

  const sweep = async () => {
    const released = await expireReservations(collections).catch((error) => {
      process.stderr.write(`Reservation sweep failed: ${error.message}\n`);
      return 0;
    });
    if (released) process.stdout.write(`Released ${released} expired reservation(s)\n`);
  };
  await sweep();
  const timer = setInterval(sweep, 60_000);
  timer.unref?.();

  const app = createApp({ collections });
  app.listen(port, () => {
    process.stdout.write(`API listening on ${port}\n`);
  });
}

start().catch((err) => {
  process.stderr.write(`${err?.stack || err}\n`);
  process.exit(1);
});
