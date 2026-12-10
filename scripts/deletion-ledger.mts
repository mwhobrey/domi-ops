/** No dotenv: target and control credentials must be supplied explicitly. */
import { closeDb, createDb, assertIndependentLedger, assertDeletedHouseholdsAbsent, deletedHouseholds, deletionObjectStore, recordHouseholdDeletion, replayHouseholdDeletions } from "../packages/db/dist/index.js";
import type { Env } from "../packages/config/dist/index.js";

const [mode, ...flags] = process.argv.slice(2);
const required = (name: string) => { const value = process.env[name]; if (!value) throw new Error(`${name} required`); return value; };
if (!["record", "check", "replay"].includes(mode)) throw new Error("Usage: deletion-ledger.mts record|check|replay [--approved-household-records-deletion] [--offline --apply]");
const targetUrl = required("DELETION_TARGET_DATABASE_URL"), ledgerUrl = required("DELETION_LEDGER_DATABASE_URL"), instanceId = required("DELETION_LEDGER_INSTANCE_ID");
assertIndependentLedger(targetUrl, ledgerUrl, instanceId);
if (mode === "record" && !flags.includes("--approved-household-records-deletion")) throw new Error("Complete requester, affected-adult, scope and exception verification first");
if (mode === "replay" && (!flags.includes("--offline") || !flags.includes("--apply"))) throw new Error("Stop and drain API, workers, web/share delivery and uploads; then explicitly use --offline --apply");
const target = createDb(targetUrl), ledger = createDb(ledgerUrl);
try {
  if (mode === "record") {
    await recordHouseholdDeletion(ledger, instanceId, required("DELETION_HOUSEHOLD_ID"), required("DELETION_CASE_DIGEST"));
    console.log(JSON.stringify({ mode, recorded: true, applicationDataChanged: false }));
  } else {
    const env = { S3_ENDPOINT: required("DELETION_S3_ENDPOINT"), S3_BUCKET: required("DELETION_S3_BUCKET"), S3_ACCESS_KEY: required("DELETION_S3_ACCESS_KEY"), S3_SECRET_KEY: required("DELETION_S3_SECRET_KEY"), S3_REGION: process.env.DELETION_S3_REGION ?? "us-east-1", S3_FORCE_PATH_STYLE: process.env.DELETION_S3_FORCE_PATH_STYLE !== "false" } as Env;
    const store = deletionObjectStore(env);
    try {
      if (mode === "replay") await replayHouseholdDeletions(target, ledger, instanceId, store);
      else await assertDeletedHouseholdsAbsent(target, ledger, instanceId, store);
      console.log(JSON.stringify({ mode, safe: true, tombstonesChecked: (await deletedHouseholds(ledger, instanceId)).length }));
    } finally { store.close(); }
  }
} finally { await closeDb(target); await closeDb(ledger); }
