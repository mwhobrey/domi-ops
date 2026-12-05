import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

test("BullMQ can load and construct its Redis driver from its own location", () => {
  const requireFromBullmq = createRequire(import.meta.resolve("bullmq"));
  const driver = requireFromBullmq("ioredis");
  const Redis = driver.default ?? driver;
  const client = new Redis({ lazyConnect: true, protocol: 2, maxRetriesPerRequest: null });
  try {
    assert.equal(client.status, "wait");
  } finally {
    client.disconnect();
  }
});
