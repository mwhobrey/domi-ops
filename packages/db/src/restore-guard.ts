import type { Env } from "@domi-ops/config";
import { closeDb, createDb, type Database } from "./client.js";
import { assertDeletedHouseholdsAbsent, assertIndependentLedger, assertLedgerReader } from "./deletion-ledger.js";
import { deletionObjectStore } from "./deletion-object-store.js";

export function createRestoreGuard(db: Database, env: Env): { assertSafe(): Promise<void>; close(): Promise<void> } {
  if (!env.RESTORE_GUARD_REQUIRED) return { async assertSafe() {}, async close() {} };
  if (!env.DELETION_LEDGER_DATABASE_URL || !env.DELETION_LEDGER_INSTANCE_ID) throw new Error("Required deletion ledger configuration missing");
  assertIndependentLedger(env.DATABASE_URL, env.DELETION_LEDGER_DATABASE_URL, env.DELETION_LEDGER_INSTANCE_ID);
  const ledger = createDb(env.DELETION_LEDGER_DATABASE_URL);
  const store = deletionObjectStore(env);
  return {
    async assertSafe() {
      try {
        await assertLedgerReader(ledger);
        await assertDeletedHouseholdsAbsent(db, ledger, env.DELETION_LEDGER_INSTANCE_ID!, store);
      }
      catch { throw new Error("Deletion/restore safety check failed; traffic and jobs blocked"); }
    },
    async close() { store.close(); await closeDb(ledger); },
  };
}
