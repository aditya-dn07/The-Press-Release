const { fixture } = require("./public-fixture.cjs");
const { Client } = require("pg");
const { once } = require("node:events");
it("diagnoses administrative termination without an uncaught fixture error and cleans up its own database", async () => {
  const f = await fixture("http://localhost:32179");
  const admin = new Client(f.db.connectionParameters);
  await admin.connect();
  try {
    const pid = (await f.db.query("SELECT pg_backend_pid() AS pid")).rows[0]
      .pid;
    const error = once(f.db, "error");
    await admin.query("SELECT pg_terminate_backend($1)", [pid]);
    expect((await error)[0].code).toBe("57P01");
    expect(() => f.check()).toThrow(/administrator command/);
  } finally {
    await admin.end();
    await f.close();
  }
});
