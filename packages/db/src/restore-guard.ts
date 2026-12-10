import type { Env } from "@domi-ops/config";
import { closeDb, createDb, type Database } from "./client.js";
import { assertDeletedHouseholdsAbsent, assertIndependentLedger, assertLedgerReader } from "./deletion-ledger.js";
import { deletionObjectStore } from "./deletion-object-store.js";

export function createCachedRestoreVerification(verify: () => Promise<void>, now = () => performance.now()) {
  let verifiedAt: number | null = null, closed = false;
  let inFlight: Promise<void> | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  const verifyNow = (): Promise<void> => {
    if (closed) return Promise.reject(new Error("Restore verification is closed"));
    if (inFlight) return inFlight;
    inFlight = Promise.resolve().then(verify).then(() => { verifiedAt = now(); }, () => {
      verifiedAt = null;
      throw new Error("Deletion/restore safety verification failed");
    }).finally(() => { inFlight = null; });
    return inFlight;
  };
  return {
    verifyNow,
    start() {
      if (closed) return Promise.reject(new Error("Restore verification is closed"));
      if (!timer) timer = setInterval(() => { void verifyNow().catch(() => {}); }, 30_000).unref();
      return verifyNow();
    },
    assertSafe() {
      if (closed || verifiedAt === null || now() - verifiedAt >= 90_000) throw new Error("Restore safety state unavailable or stale");
    },
    async close() {
      closed = true; verifiedAt = null;
      if (timer) clearInterval(timer);
      await inFlight?.catch(() => {});
    },
  };
}

export function createRestoreGuard(db: Database, env: Env) {
  if (!env.RESTORE_GUARD_REQUIRED) return { async start() {}, async verifyNow() {}, assertSafe() {}, async close() {} };
  if (!env.DELETION_LEDGER_DATABASE_URL || !env.DELETION_LEDGER_INSTANCE_ID) throw new Error("Required deletion ledger configuration missing");
  assertIndependentLedger(env.DATABASE_URL, env.DELETION_LEDGER_DATABASE_URL, env.DELETION_LEDGER_INSTANCE_ID);
  const ledger = createDb(env.DELETION_LEDGER_DATABASE_URL);
  const store = deletionObjectStore(env);
  const verification = createCachedRestoreVerification(async () => {
    await assertLedgerReader(ledger);
    await assertDeletedHouseholdsAbsent(db, ledger, env.DELETION_LEDGER_INSTANCE_ID!, store);
  });
  return {
    start: verification.start,
    verifyNow: verification.verifyNow,
    assertSafe: verification.assertSafe,
    async close() { await verification.close(); store.close(); await closeDb(ledger); },
  };
}
