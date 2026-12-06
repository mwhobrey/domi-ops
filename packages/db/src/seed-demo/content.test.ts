import { describe, expect, it } from "vitest";
import { subscriptionAllowsWork } from "@domi-ops/config";
import type { Database } from "../client.js";
import { householdSubscriptions, households } from "../schema/index.js";
import { insertDemoHousehold } from "./content.js";
import { DEMO_MODULES, DEMO_SLUG } from "./constants.js";

describe("hosted demo provisioning", () => {
  it("gives only the newly seeded fictional household an active, non-Stripe entitlement", async () => {
    const writes: { table: unknown; values: Record<string, unknown> }[] = [];
    const db = {
      insert(table: unknown) {
        return {
          values(values: Record<string, unknown>) {
            writes.push({ table, values });
            return { returning: async () => [{ id: "new-demo-household" }] };
          },
        };
      },
    } as unknown as Database;

    expect(await insertDemoHousehold(db)).toBe("new-demo-household");
    expect(writes[0].table).toBe(households);
    expect(writes[0].values.slug).toBe(DEMO_SLUG);
    const entitlement = writes.find((w) => w.table === householdSubscriptions)?.values;
    expect(entitlement).toMatchObject({ householdId: "new-demo-household", provider: "demo", status: "active" });
    expect(JSON.parse(entitlement!.modulesEntitled as string)).toEqual(DEMO_MODULES);
    expect(entitlement).not.toHaveProperty("stripeCustomerId");
    expect(entitlement).not.toHaveProperty("stripeSubscriptionId");
    expect(subscriptionAllowsWork({ status: entitlement!.status as "active", trialEndsAt: null, currentPeriodEnd: null, pastDueSince: null })).toBe(true);
  });
});
