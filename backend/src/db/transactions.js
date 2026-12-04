async function supportsTransactions(client) {
  if (!client) return false;
  try {
    const hello = await client.db("admin").command({ hello: 1 });
    return Boolean(hello.setName) || hello.msg === "isdbgrid";
  } catch {
    return false;
  }
}

async function withTransaction(client, work) {
  if (!(await supportsTransactions(client))) return work(null);

  const session = client.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        result = await work(session);
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" }
      }
    );
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = { supportsTransactions, withTransaction };
