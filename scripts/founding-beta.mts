/** Operator-only: supply credentials explicitly; never load a checkout's .env. */
import Stripe from "stripe";
import { sql } from "drizzle-orm";
import { billingBetaAdmissions, closeDb, createDb, withSystemContext } from "../packages/db/dist/index.js";
import { betaCodeHash, betaEmailHash, generateBetaCode } from "../apps/api/src/lib/founding-beta-policy.js";
import { extendBetaForFeedback } from "../apps/api/src/lib/founding-beta-keep.js";

const [command, ...args] = process.argv.slice(2);
const option = (name: string) => { const at = args.indexOf(name); return at < 0 ? undefined : args[at + 1]; };
if (!command || command === "--help") {
  console.log("founding-beta.mts issue --approved-tester-email <adult-email> [--expires-at <ISO>]\nfounding-beta.mts extend --household <UUID> --feedback-completed-at <ISO>\nSupply BETA_DATABASE_URL. Extension also requires BETA_STRIPE_SECRET_KEY. Never paste keys into arguments or commit them.");
  process.exit(0);
}
if (!process.env.BETA_DATABASE_URL) throw new Error("BETA_DATABASE_URL is required");
const db = createDb(process.env.BETA_DATABASE_URL);
try {
  const [role] = await db.execute<{ superuser: boolean; bypass: boolean }>(sql`select rolsuper as superuser, rolbypassrls as bypass from pg_roles where rolname = current_user`);
  if (role.superuser || role.bypass) throw new Error("Use the restricted application role for beta operations");
  if (command === "issue") {
    const email = option("--approved-tester-email")?.trim().toLowerCase();
    const expiresAt = option("--expires-at") ? new Date(option("--expires-at")!) : new Date(Date.now() + 7 * 86400000);
    if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now() || expiresAt.getTime() > Date.now() + 30 * 86400000) throw new Error("An approved adult email and an expiry within 30 days are required");
    const code = generateBetaCode();
    const [row] = await withSystemContext(db, (tx) => tx.insert(billingBetaAdmissions).values({ codeHash: betaCodeHash(code), approvedEmailHash: betaEmailHash(email), expiresAt }).returning({ id: billingBetaAdmissions.id }));
    console.log(JSON.stringify({ id: row.id, code, expiresAt: expiresAt.toISOString(), note: "Deliver privately to the approved adult. The raw code cannot be recovered from the database." }));
  } else if (command === "extend") {
    const householdId = option("--household"), completed = option("--feedback-completed-at");
    if (!householdId || !/^[0-9a-f-]{36}$/.test(householdId) || !completed || !process.env.BETA_STRIPE_SECRET_KEY) throw new Error("Household, completed-feedback date and Stripe credential are required");
    const result = await extendBetaForFeedback(db, new Stripe(process.env.BETA_STRIPE_SECRET_KEY), householdId, new Date(completed));
    console.log(JSON.stringify(result));
  } else throw new Error("Unknown beta operation");
} finally { await closeDb(db); }
