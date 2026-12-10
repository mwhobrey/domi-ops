import { sql } from "drizzle-orm";
import type { Database } from "./client.js";
import { withHouseholdContext } from "./tenant-context.js";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function deletionPrefixes(householdId: string): string[] {
  if (!uuid.test(householdId)) throw new Error("Invalid deletion household ID");
  return [`drive/${householdId}/`, `school/${householdId}/`, `avatars/${householdId}/`, `households/${householdId}/shopping/receipts/`];
}

export function assertIndependentLedger(applicationUrl: string, ledgerUrl: string, instanceId: string): void {
  if (!uuid.test(instanceId)) throw new Error("Deletion ledger instance ID required");
  const app = new URL(applicationUrl), ledger = new URL(ledgerUrl);
  if (!/^postgres(ql)?:$/.test(ledger.protocol) ||
      app.hostname.toLowerCase() === ledger.hostname.toLowerCase() && (app.port || "5432") === (ledger.port || "5432")) {
    throw new Error("Deletion ledger must use an independent database endpoint");
  }
}

export async function deletedHouseholds(ledger: Database, instanceId: string): Promise<string[]> {
  if (!uuid.test(instanceId)) throw new Error("Invalid ledger instance ID");
  const instance = await ledger.execute(sql`select instance_id from domi_deletion_ledger.instances where instance_id=${instanceId}::uuid`);
  if (instance.length !== 1) throw new Error("Deletion ledger instance unavailable");
  const rows = await ledger.execute<{ household_id: string }>(sql`select household_id from domi_deletion_ledger.tombstones where instance_id=${instanceId}::uuid order by household_id`);
  return rows.map(row => { deletionPrefixes(row.household_id); return row.household_id; });
}

export async function assertLedgerReader(ledger: Database): Promise<void> {
  const [row] = await ledger.execute<{ mutable: boolean }>(sql`select
    has_table_privilege(current_user,'domi_deletion_ledger.tombstones','INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER')
    or has_table_privilege(current_user,'domi_deletion_ledger.instances','INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER')
    or has_schema_privilege(current_user,'domi_deletion_ledger','CREATE')
    or pg_has_role(current_user,'domi_ledger_writer','MEMBER') as mutable`);
  if (!row || row.mutable) throw new Error("Runtime deletion ledger credentials must be read only");
}

/** Call before touching application rows or storage. Case digest refers to restricted support authorization. */
export async function recordHouseholdDeletion(ledger: Database, instanceId: string, householdId: string, caseDigest: string): Promise<void> {
  deletionPrefixes(householdId);
  if (!/^[a-f0-9]{64}$/.test(caseDigest)) throw new Error("Verified support case digest required");
  await deletedHouseholds(ledger, instanceId);
  await ledger.execute(sql`insert into domi_deletion_ledger.tombstones(instance_id,household_id,case_digest)
    values(${instanceId}::uuid,${householdId}::uuid,${caseDigest}) on conflict(instance_id,household_id) do nothing`);
}

export type DeletionObjectStore = {
  assertAbsent(prefixes: string[]): Promise<void>;
  removeAllVersions(prefixes: string[]): Promise<void>;
};

async function householdRows(db: Database, householdId: string): Promise<number> {
  return withHouseholdContext(db, householdId, async tx => {
    const tables = await tx.execute<{ table_name: string }>(sql`select c.relname as table_name
      from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid
      where n.nspname='public' and c.relkind in ('r','p') and a.attname='household_id' and not a.attisdropped order by c.relname`);
    let total = Number((await tx.execute<{ count: string }>(sql`select count(*) from households where id=${householdId}::uuid`))[0].count);
    for (const row of tables) {
      total += Number((await tx.execute<{ count: string }>(sql`select count(*) from ${sql.identifier(row.table_name)} where household_id=${householdId}::uuid`))[0].count);
    }
    return total;
  });
}

export async function assertDeletedHouseholdsAbsent(db: Database, ledger: Database, instanceId: string, store: DeletionObjectStore): Promise<void> {
  for (const id of await deletedHouseholds(ledger, instanceId)) {
    if (await householdRows(db, id)) throw new Error("Restore blocked: deleted household records present");
    await store.assertAbsent(deletionPrefixes(id));
  }
}

/** Offline operator replay only. A tombstone remains authoritative after a partial failure. */
export async function replayHouseholdDeletions(db: Database, ledger: Database, instanceId: string, store: DeletionObjectStore): Promise<void> {
  for (const id of await deletedHouseholds(ledger, instanceId)) {
    await store.removeAllVersions(deletionPrefixes(id));
    await withHouseholdContext(db, id, tx => tx.execute(sql`delete from households where id=${id}::uuid`));
  }
  await assertDeletedHouseholdsAbsent(db, ledger, instanceId, store);
}
