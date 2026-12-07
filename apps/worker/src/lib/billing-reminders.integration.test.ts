import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { Env } from "@domi-ops/config";
import { closeDb, createDb, healthMedications, householdMembers, households, householdSubscriptions, userNotifications, users, withHouseholdContext, withSystemContext, type Database } from "@domi-ops/db";
import { runHouseholdSyncJob } from "./household-sync-job.js";

const url = process.env.HOSTED_TEST_DATABASE_URL;
(url ? describe : describe.skip)("paid grace and reminder recovery through the real worker wrapper", () => {
  let db: Database, householdId: string, userId: string;
  const env = { DEPLOYMENT_MODE: "shared", ENCRYPTION_KEY: "synthetic-health-encryption-key-32chars" } as Env;
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2027-01-03T00:00:00Z"));
    db = createDb(url!);
    await withSystemContext(db, async (tx) => {
      const [h] = await tx.insert(households).values({ name: "Synthetic billing reminder", timezone: "UTC", modulesEnabled: '["health"]' }).returning(); householdId = h.id;
      const [u] = await tx.insert(users).values({ email: `${randomUUID()}@example.test`, pushHealthRemindersEnabled: true }).returning(); userId = u.id;
      await tx.insert(householdSubscriptions).values({ householdId, modulesEntitled: '["health"]', status: "past_due", pastDueSince: new Date("2027-01-01T00:00:00Z"), currentPeriodEnd: new Date("2027-02-01T00:00:00Z") });
      await withHouseholdContext(tx, householdId, async (tx) => {
        const [member] = await tx.insert(householdMembers).values({ householdId, userId, role: "owner" }).returning();
        await tx.insert(healthMedications).values({ householdId, memberId: member.id, name: "Synthetic sample", scheduleKind: "scheduled", scheduleJson: '{"times":["00:00"]}', reminderOffsetsJson: "[0]" });
      });
    });
  });
  afterAll(async () => {
    vi.useRealTimers();
    if (!db) return;
    await withSystemContext(db, async (tx) => { if (householdId) await tx.delete(households).where(eq(households.id, householdId)); if (userId) await tx.delete(users).where(eq(users.id, userId)); });
    await closeDb(db);
  });
  const notices = () => withHouseholdContext(db, householdId, (tx) => tx.select().from(userNotifications).where(eq(userNotifications.userId, userId)));
  const job = () => runHouseholdSyncJob(db, env, "health.med.reminder.household", { householdId });
  it("allows grace, stops at 72 hours, suppresses stale reminders on recovery and deduplicates the next current reminder", async () => {
    await job(); expect(await notices()).toHaveLength(1);
    vi.setSystemTime(new Date("2027-01-04T00:00:00Z"));
    await job(); expect(await notices()).toHaveLength(1);
    await withHouseholdContext(db, householdId, (tx) => tx.update(householdSubscriptions).set({ status: "active", pastDueSince: null }).where(eq(householdSubscriptions.householdId, householdId)));
    vi.setSystemTime(new Date("2027-01-04T02:00:00Z"));
    await job(); expect(await notices()).toHaveLength(1);
    vi.setSystemTime(new Date("2027-01-05T00:00:00Z"));
    await Promise.all([job(), job()]); expect(await notices()).toHaveLength(2);
  });
});
