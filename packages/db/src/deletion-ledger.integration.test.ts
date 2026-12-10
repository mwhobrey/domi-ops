import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { closeDb, createDb, type Database } from "./client.js";
import { withHouseholdContext, withSystemContext } from "./tenant-context.js";
import { assertDeletedHouseholdsAbsent, assertIndependentLedger, assertLedgerReader, deletedHouseholds, recordHouseholdDeletion, replayHouseholdDeletions, type DeletionObjectStore } from "./deletion-ledger.js";

const targetUrl = process.env.HOSTED_TEST_DATABASE_URL, controlUrl = process.env.HOSTED_LEDGER_ADMIN_DATABASE_URL;
(targetUrl && controlUrl ? describe : describe.skip)("independent deletion ledger and restore gate", () => {
  const instance = randomUUID(), deleted = randomUUID(), control = randomUUID();
  const files = new Set([`drive/${deleted}/v1`, `drive/${deleted}/v2`, `drive/${control}/keep`]);
  const target = createDb(targetUrl!), ledger = createDb(controlUrl!), admin = postgres(controlUrl!, { max: 1 });
  let initialized = false;
  const store: DeletionObjectStore = {
    async assertAbsent(prefixes) { if ([...files].some(key => prefixes.some(prefix => key.startsWith(prefix)))) throw new Error("Deleted file version exists"); },
    async removeAllVersions(prefixes) { for (const key of files) if (prefixes.some(prefix => key.startsWith(prefix))) files.delete(key); },
  };
  beforeAll(async () => {
    for (const url of [targetUrl!, controlUrl!]) if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)) throw new Error("Ledger tests require explicit local QA databases");
    assertIndependentLedger(targetUrl!, controlUrl!, instance);
    const existing = await admin`select to_regnamespace('domi_deletion_ledger') as schema`;
    if (existing[0].schema) throw new Error("Refusing to overwrite an existing control schema");
    const ddl = (await readFile(new URL("../../../deploy/deletion-ledger.sql", import.meta.url), "utf8")).replace(":'instance_id'", `'${instance}'`);
    await admin.unsafe(ddl).simple(); initialized = true;
    await withSystemContext(target, async tx => {
      await tx.execute(sql`insert into households(id,name) values(${deleted}::uuid,'Synthetic deletion target'),(${control}::uuid,'Synthetic deletion control')`);
    });
  });
  afterAll(async () => {
    await withSystemContext(target, tx => tx.execute(sql`delete from households where id in (${deleted}::uuid,${control}::uuid)`));
    if (initialized) {
      const rows = await admin`select instance_id from domi_deletion_ledger.instances`;
      if (rows.length !== 1 || rows[0].instance_id !== instance) throw new Error("Control schema ownership changed; cleanup refused");
      await admin.unsafe("drop schema domi_deletion_ledger cascade");
    }
    await Promise.all([closeDb(target), closeDb(ledger), admin.end()]);
  });
  it("rejects an application-cluster ledger even in another database", () => {
    const same = new URL(targetUrl!); same.pathname = "/different_database";
    expect(() => assertIndependentLedger(targetUrl!, same.href, instance)).toThrow("independent");
  });
  it("refuses unknown installation identity and missing schema", async () => {
    await expect(deletedHouseholds(ledger, randomUUID())).rejects.toThrow("instance unavailable");
    await expect(deletedHouseholds(target, instance)).rejects.toThrow();
  });
  it("records before deletion, is idempotent, and blocks restored rows", async () => {
    await recordHouseholdDeletion(ledger, instance, deleted, "a".repeat(64));
    await recordHouseholdDeletion(ledger, instance, deleted, "a".repeat(64));
    expect(await deletedHouseholds(ledger, instance)).toEqual([deleted]);
    await expect(assertDeletedHouseholdsAbsent(target, ledger, instance, store)).rejects.toThrow("records present");
  });
  it("enforces read-only runtime and append-only writer capability roles", async () => {
    await expect(admin.begin(async tx => { await tx.unsafe("set local role domi_ledger_reader"); await tx`delete from domi_deletion_ledger.tombstones`; })).rejects.toThrow();
    await expect(admin.begin(async tx => { await tx.unsafe("set local role domi_ledger_writer"); await tx`update domi_deletion_ledger.tombstones set case_digest=${"b".repeat(64)}`; })).rejects.toThrow();
    await expect(admin`truncate domi_deletion_ledger.tombstones`).rejects.toThrow("append only");
    await expect(admin`delete from domi_deletion_ledger.tombstones`).rejects.toThrow("append only");
  });
  it("retains the tombstone and blocks traffic after failed storage replay", async () => {
    await expect(replayHouseholdDeletions(target, ledger, instance, { ...store, async removeAllVersions() { throw new Error("Synthetic storage outage"); } })).rejects.toThrow("outage");
    expect(await deletedHouseholds(ledger, instance)).toEqual([deleted]);
    await expect(assertDeletedHouseholdsAbsent(target, ledger, instance, store)).rejects.toThrow();
  });
  it("rejects privileged runtime credentials and accepts the SELECT-only capability", async () => {
    await expect(assertLedgerReader(ledger)).rejects.toThrow("read only");
    await ledger.transaction(async tx => {
      await tx.execute(sql`set local role domi_ledger_reader`);
      await assertLedgerReader(tx as unknown as Database);
    });
  });
  it("replays only tombstoned households, preserves the control, and is repeatable", async () => {
    await replayHouseholdDeletions(target, ledger, instance, store);
    await replayHouseholdDeletions(target, ledger, instance, store);
    await assertDeletedHouseholdsAbsent(target, ledger, instance, store);
    expect([...files]).toEqual([`drive/${control}/keep`]);
    const rows = await withHouseholdContext(target, control, tx => tx.execute(sql`select id from households where id=${control}::uuid`));
    expect(rows).toHaveLength(1);
  });
  it("blocks storage resurrection even when no household row reappears", async () => {
    files.add(`drive/${deleted}/resurrected-version`);
    await expect(assertDeletedHouseholdsAbsent(target, ledger, instance, store)).rejects.toThrow("version exists");
    await replayHouseholdDeletions(target, ledger, instance, store);
  });
});
