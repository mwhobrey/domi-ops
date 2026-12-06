import { describe, expect, it, vi } from "vitest";
import type { Database } from "../client.js";
import { wipeDemoHousehold } from "./members.js";

function fakeDb(rows: unknown[][]) {
  const remove = vi.fn(() => ({ where: vi.fn(async () => undefined) }));
  const select = vi.fn(() => ({ from: () => ({ where: () => {
    const result = Promise.resolve(rows.shift() ?? []);
    return Object.assign(result, { limit: () => result });
  } }) }));
  return { db: { select, delete: remove } as unknown as Database, remove, select };
}

describe("shared-server demo reset boundaries", () => {
  it("does not search for or delete users by globally matching demo usernames when the household is absent", async () => {
    const { db, remove, select } = fakeDb([[]]);
    await wipeDemoHousehold(db);
    expect(remove).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("refuses to delete any data if a demo member also belongs to another household", async () => {
    const { db, remove } = fakeDb([[{ id: "demo" }], [{ userId: "shared-user" }], [{ householdId: "demo" }, { householdId: "real" }]]);
    await expect(wipeDemoHousehold(db)).rejects.toThrow("belongs to another household");
    expect(remove).not.toHaveBeenCalled();
  });
});
