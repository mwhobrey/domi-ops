import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray, sql } from "drizzle-orm";
import { closeDb, createDb, type Database } from "../client.js";
import { householdMembers, households, schoolHoursLog, schoolInstructionDays, users } from "../schema/index.js";
import { withHouseholdContext, withWorkerScanContext } from "../tenant-context.js";
import { seedDemoContent } from "./content.js";
import type { DemoSeedContext } from "./members.js";

const TEST_URL = process.env.HOSTED_TEST_DATABASE_URL;
const maybeDescribe = TEST_URL ? describe : describe.skip;

maybeDescribe("demo content under hosted RLS", () => {
  let db: Database;
  let ctx: DemoSeedContext;
  let otherHouseholdId: string;
  const userIds: string[] = [];
  const householdIds: string[] = [];

  beforeAll(async () => {
    db = createDb(TEST_URL!);
    await withWorkerScanContext(db, async (tx) => {
      const [household, other] = await tx.insert(households).values([
        { name: `demo-rls-${randomUUID()}`, timezone: "America/Chicago" },
        { name: `demo-other-${randomUUID()}` },
      ]).returning();
      householdIds.push(household.id, other.id);
      otherHouseholdId = other.id;
      const members = {} as DemoSeedContext["members"];
      for (const key of ["maria", "james", "sofia", "lucas"] as const) {
        const [user] = await tx.insert(users).values({ email: `${randomUUID()}@example.test`, displayName: key }).returning();
        userIds.push(user.id);
        const [member] = await tx.insert(householdMembers).values({ householdId: household.id, userId: user.id, name: key, role: key === "maria" ? "owner" : "child" }).returning();
        members[key] = { userId: user.id, memberId: member.id };
      }
      ctx = { householdId: household.id, members, ownerUserId: members.maria.userId };
    });
  });

  afterAll(async () => {
    if (!db) return;
    await withWorkerScanContext(db, async (tx) => {
      if (householdIds.length) await tx.delete(households).where(inArray(households.id, householdIds));
      if (userIds.length) await tx.delete(users).where(inArray(users.id, userIds));
    });
    await closeDb(db);
  });

  it("seeds days and hours for both students without widening RLS policies or leaking tenant context", async () => {
    const [role] = await db.execute<{ bypass: boolean }>(sql`select rolbypassrls as bypass from pg_roles where rolname = current_user`);
    expect(role.bypass).toBe(false);
    await withWorkerScanContext(db, async (tx) => {
      await seedDemoContent(tx, ctx, undefined);
      const [scope] = await tx.execute<{ value: string | null }>(sql`select current_setting('app.current_household_id', true) as value`);
      expect(scope.value ?? "").toBe("");
    });
    await withHouseholdContext(db, ctx.householdId, async (tx) => {
      const days = await tx.select().from(schoolInstructionDays);
      const hours = await tx.select().from(schoolHoursLog);
      for (const key of ["sofia", "lucas"] as const) {
        expect(days.filter((row) => row.studentMemberId === ctx.members[key].memberId).length).toBeGreaterThan(0);
        expect(hours.filter((row) => row.studentMemberId === ctx.members[key].memberId).reduce((sum, row) => sum + row.minutes, 0)).toBeGreaterThan(0);
      }
    });
    const otherView = await withHouseholdContext(db, otherHouseholdId, (tx) => tx.select().from(schoolInstructionDays).where(eq(schoolInstructionDays.householdId, ctx.householdId)));
    expect(otherView).toHaveLength(0);
  }, 30_000);
});
