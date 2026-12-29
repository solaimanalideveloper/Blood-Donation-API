import assert from "node:assert/strict";
import { mock, test } from "node:test";

let connectAttempts = 0;
let indexAttempts = 0;
let shouldFailConnect = false;
const calls: string[] = [];

mock.module(new URL("./db.ts", import.meta.url).href, {
  exports: {
    connectToMongoDB: async () => {
      connectAttempts += 1;
      calls.push("connect");
      if (shouldFailConnect) throw new Error("MongoDB unavailable");
    },
  },
});
mock.module(new URL("./indexes.ts", import.meta.url).href, {
  exports: {
    ensureDatabaseIndexes: async () => {
      indexAttempts += 1;
      calls.push("indexes");
    },
  },
});

const { initializeDatabase } = await import("./database.ts");

test("retries initialization failures and then shares successful initialization", async () => {
  shouldFailConnect = true;
  await assert.rejects(initializeDatabase(), /MongoDB unavailable/);
  assert.equal(indexAttempts, 0);

  shouldFailConnect = false;
  await Promise.all([
    initializeDatabase(),
    initializeDatabase(),
    initializeDatabase(),
  ]);

  assert.equal(connectAttempts, 2);
  assert.equal(indexAttempts, 1);
  assert.deepEqual(calls, ["connect", "connect", "indexes"]);

  await initializeDatabase();
  assert.equal(connectAttempts, 2);
  assert.equal(indexAttempts, 1);
});
