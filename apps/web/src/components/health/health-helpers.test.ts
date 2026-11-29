import { describe, expect, it } from "vitest";
import {
  buildHealthLogFeed,
  defaultMealTitle,
  displayHealthEventTitle,
  doseLogTitle,
  eventsOnDayForMember,
  draftsToFoodLogEntries,
  foodLogEntriesToDrafts,
  formatEventWhen,
  formatFoodLogSummary,
  formatReadingsSummary,
  groupLoggedDosesBySlot,
  groupMedsByMember,
  groupPendingDosesByMemberThenTime,
  isAsNeededMedScheduleKind,
  isDosePastDue,
  memberLabel,
  mergeTodayEntriesForMember,
  painDraftsForRegions,
  readingDraftsForMetrics,
  resolveDefaultMemberId,
  scheduleKindLabel,
  filterMedicationDirectory,
  formatMedScheduleSummary,
  formatMedicationGroupOptionLabel,
} from "./health-helpers";
import type {
  FoodLogEntry,
  HealthEvent,
  HealthMedication,
  LoggedDose,
  PendingDose,
  PendingGroupDose,
} from "./health-types";

describe("scheduleKindLabel", () => {
  it("labels each schedule kind", () => {
    expect(scheduleKindLabel("otc")).toBe("OTC");
    expect(scheduleKindLabel("prn")).toBe("PRN");
    expect(scheduleKindLabel("interval")).toBe("Every…");
    expect(scheduleKindLabel("scheduled")).toBe("Scheduled");
  });
});

describe("isAsNeededMedScheduleKind", () => {
  it("includes OTC for Today quick-log filtering", () => {
    expect(isAsNeededMedScheduleKind("otc")).toBe(true);
    expect(isAsNeededMedScheduleKind("scheduled")).toBe(false);
  });
});

describe("memberLabel / resolveDefaultMemberId", () => {
  const members = [
    { memberId: "m1", label: "Alex" },
    { memberId: "m2", label: "Sam" },
  ];

  it("looks up a member's label, falling back to a generic one", () => {
    expect(memberLabel(members, "m1")).toBe("Alex");
    expect(memberLabel(members, "missing")).toBe("Member");
  });

  it("keeps the current member if they're in the list", () => {
    expect(resolveDefaultMemberId("m2", members)).toBe("m2");
  });

  it("falls back to the first member when the current one isn't in the list", () => {
    expect(resolveDefaultMemberId("missing", members)).toBe("m1");
    expect(resolveDefaultMemberId("", members)).toBe("m1");
  });

  it("returns empty string when there are no members at all", () => {
    expect(resolveDefaultMemberId("m1", [])).toBe("");
  });
});

describe("groupPendingDosesByMemberThenTime", () => {
  it("buckets doses by member, then by time (sorted)", () => {
    const doses: PendingDose[] = [
      { medicationId: "a", name: "A", scheduledAt: "", scheduledTime: "08:00", scheduledTimeLabel: "8am", memberId: "m1" },
      { medicationId: "b", name: "B", scheduledAt: "", scheduledTime: "20:00", scheduledTimeLabel: "8pm", memberId: "m1" },
      { medicationId: "c", name: "C", scheduledAt: "", scheduledTime: "08:00", scheduledTimeLabel: "8am", memberId: "m2" },
    ];
    const grouped = groupPendingDosesByMemberThenTime(doses);
    expect(grouped).toHaveLength(2);
    const m1 = grouped.find((g) => g.memberId === "m1")!;
    expect(m1.times.map((t) => t.scheduledTime)).toEqual(["08:00", "20:00"]);
    expect(m1.times[0].doses).toHaveLength(1);
  });
});

describe("groupMedsByMember", () => {
  it("groups medications by memberId, preserving encounter order", () => {
    const meds = [
      { id: "1", memberId: "m1" },
      { id: "2", memberId: "m2" },
      { id: "3", memberId: "m1" },
    ] as HealthMedication[];
    const grouped = groupMedsByMember(meds);
    expect(grouped.map((g) => g.memberId)).toEqual(["m1", "m2"]);
    expect(grouped[0].meds.map((m) => m.id)).toEqual(["1", "3"]);
  });
});

describe("mergeTodayEntriesForMember", () => {
  it("interleaves ad-hoc time buckets and persisted groups by scheduledTime", () => {
    const adhoc = [{ scheduledTime: "12:00", label: "Noon", doses: [] as PendingDose[] }];
    const groups: PendingGroupDose[] = [
      { groupId: "g1", name: "Morning meds", scheduledAt: "", scheduledTime: "08:00", scheduledTimeLabel: "8am", memberId: "m1", medications: [] },
    ];
    const merged = mergeTodayEntriesForMember(adhoc, groups);
    expect(merged.map((e) => e.scheduledTime)).toEqual(["08:00", "12:00"]);
    expect(merged[0].kind).toBe("group");
    expect(merged[1].kind).toBe("adhoc");
  });
});

describe("formatEventWhen", () => {
  const base: HealthEvent = {
    id: "1",
    memberId: "m1",
    medicationId: null,
    type: "other",
    title: "t",
    notes: null,
    startedAt: null,
    endedAt: null,
    visibility: "household",
  };

  it("formats a date-only event", () => {
    expect(formatEventWhen({ ...base, startDate: "2026-03-15" })).toBe("Mar 15, 2026");
  });

  it("formats a date + time event", () => {
    const result = formatEventWhen({ ...base, startDate: "2026-03-15", startTime: "09:30" });
    expect(result).toContain("Mar 15, 2026");
    expect(result).toContain("9:30");
  });

  it("falls back to startedAt when there's no startDate", () => {
    expect(formatEventWhen({ ...base, startedAt: "2026-03-15T09:30:00.000Z" })).not.toBeNull();
  });

  it("returns null when there's no date info at all", () => {
    expect(formatEventWhen(base)).toBeNull();
  });
});

describe("food log entries", () => {
  it("starts a fresh sheet with one blank row, not zero", () => {
    const drafts = foodLogEntriesToDrafts(undefined);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].foodName).toBe("");
  });

  it("round-trips entries into drafts and back", () => {
    const entries: FoodLogEntry[] = [
      { foodName: "Rice", quantity: 1, unit: "cup", calories: 200, proteinG: 4, carbsG: 45, fatG: 0.5 },
    ];
    const drafts = foodLogEntriesToDrafts(entries);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].quantity).toBe("1");
    expect(draftsToFoodLogEntries(drafts)).toEqual(entries);
  });

  it("drops rows missing a required field (name, unit, or a valid quantity)", () => {
    const drafts = foodLogEntriesToDrafts(undefined);
    drafts[0].foodName = "Chicken";
    drafts[0].unit = "";
    drafts[0].quantity = "150";
    expect(draftsToFoodLogEntries(drafts)).toEqual([]);

    drafts[0].unit = "g";
    expect(draftsToFoodLogEntries(drafts)).toHaveLength(1);

    drafts[0].quantity = "not a number";
    expect(draftsToFoodLogEntries(drafts)).toEqual([]);
  });

  it("builds a default meal title from food names, falling back to Meal", () => {
    const drafts = foodLogEntriesToDrafts(undefined);
    expect(defaultMealTitle(drafts)).toBe("Meal");
    drafts[0].foodName = "Chicken";
    expect(defaultMealTitle(drafts)).toBe("Chicken");
  });

  it("summarizes food log entries by name", () => {
    expect(formatFoodLogSummary(undefined)).toBeNull();
    expect(
      formatFoodLogSummary([
        { foodName: "Chicken", quantity: 1, unit: "cup", calories: null, proteinG: null, carbsG: null, fatG: null },
        { foodName: "Rice", quantity: 1, unit: "cup", calories: null, proteinG: null, carbsG: null, fatG: null },
      ]),
    ).toBe("Chicken, Rice");
  });
});

describe("vitals display", () => {
  const reading = (metric: string, value: number, unit: string) => ({
    id: metric,
    metric,
    value,
    unit,
    createdAt: "2026-09-23T00:00:00.000Z",
  });

  it("summarizes readings compactly, pairing blood pressure", () => {
    expect(
      formatReadingsSummary([
        reading("blood_pressure_systolic", 135, "mmHg"),
        reading("blood_pressure_diastolic", 90, "mmHg"),
        reading("heart_rate", 65, "bpm"),
        reading("blood_oxygen", 98, "%"),
        reading("temperature", 98.6, "°F"),
      ] as never),
    ).toBe("BP 135/90 · HR 65 · SpO₂ 98% · Temp 98.6°F");
  });

  it("shows auto-generated vitals titles as Vitals but keeps typed titles", () => {
    expect(
      displayHealthEventTitle({ type: "vitals", title: "BP systolic, BP diastolic, Heart rate" }),
    ).toBe("Vitals");
    expect(displayHealthEventTitle({ type: "vitals", title: "After PT session" })).toBe(
      "After PT session",
    );
    expect(displayHealthEventTitle({ type: "sickness", title: "Heart rate" })).toBe("Heart rate");
  });
});

describe("isDosePastDue", () => {
  const now = Date.parse("2026-09-23T20:00:00.000Z");
  it("flags scheduled doses whose time has passed", () => {
    expect(isDosePastDue("2026-09-23T17:00:00.000Z", false, now)).toBe(true);
    expect(isDosePastDue("2026-09-23T23:00:00.000Z", false, now)).toBe(false);
  });
  it("never flags an interval med awaiting its first dose", () => {
    expect(isDosePastDue("2026-09-23T17:00:00.000Z", true, now)).toBe(false);
  });
});

describe("buildHealthLogFeed", () => {
  const event = (id: string, startedAt: string): HealthEvent => ({
    id,
    memberId: "m1",
    medicationId: null,
    type: "vitals",
    title: "Vitals",
    notes: null,
    startedAt,
    endedAt: null,
    visibility: "household",
  });
  const dose = (id: string, loggedAt: string, status: "taken" | "skipped" = "taken") => ({
    id,
    medicationId: "med",
    medicationName: "Effexor",
    dosage: "150mg",
    memberId: "m1",
    status,
    scheduledAt: null,
    loggedAt,
  });

  it("interleaves events and dose logs newest first", () => {
    const feed = buildHealthLogFeed(
      [event("e1", "2026-09-23T21:00:00.000Z"), event("e2", "2026-09-22T12:00:00.000Z")],
      [dose("d1", "2026-09-23T13:46:00.000Z")],
    );
    expect(feed.map((i) => (i.kind === "event" ? i.event.id : i.dose.id))).toEqual(["e1", "d1", "e2"]);
  });

  it("titles dose rows by what happened", () => {
    expect(doseLogTitle(dose("d1", "2026-09-23T13:46:00.000Z"))).toBe("Took Effexor");
    expect(doseLogTitle(dose("d2", "2026-09-23T13:46:00.000Z", "skipped"))).toBe("Skipped Effexor");
  });
});

describe("groupLoggedDosesBySlot", () => {
  const logged = (logId: string, scheduledAt: string | null, loggedAt: string): LoggedDose => ({
    logId,
    medicationId: `m-${logId}`,
    name: logId,
    memberId: "me",
    status: "taken",
    scheduledAt,
    scheduledTimeLabel: scheduledAt ? "label" : null,
    loggedAt,
    loggedAtLabel: "",
  });

  it("buckets doses by slot, earliest first, with as-needed last", () => {
    const out = groupLoggedDosesBySlot([
      logged("prn", null, "2026-09-29T15:00:00.000Z"),
      logged("b1", "2026-09-29T20:00:00.000Z", "2026-09-29T20:05:00.000Z"),
      logged("a1", "2026-09-29T13:00:00.000Z", "2026-09-29T13:02:00.000Z"),
      logged("a2", "2026-09-29T13:00:00.000Z", "2026-09-29T13:02:00.000Z"),
    ]);
    expect(out.map((s) => s.scheduledAt)).toEqual([
      "2026-09-29T13:00:00.000Z",
      "2026-09-29T20:00:00.000Z",
      null,
    ]);
    expect(out[0]!.doses.map((d) => d.logId)).toEqual(["a1", "a2"]);
  });

  it("orders as-needed doses by when they were logged", () => {
    const out = groupLoggedDosesBySlot([
      logged("late", null, "2026-09-29T18:00:00.000Z"),
      logged("early", null, "2026-09-29T09:00:00.000Z"),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]!.doses.map((d) => d.logId)).toEqual(["early", "late"]);
  });
});

describe("eventsOnDayForMember", () => {
  const ev = (id: string, over: Partial<HealthEvent>): HealthEvent =>
    ({
      id,
      memberId: "me",
      medicationId: null,
      type: "pain",
      title: id,
      notes: null,
      startedAt: null,
      endedAt: null,
      visibility: "household",
      ...over,
    }) as HealthEvent;

  it("keeps only that member's events on the day, oldest first", () => {
    const out = eventsOnDayForMember(
      [
        ev("late", { startedAt: "2026-09-29T20:00:00.000Z" }),
        ev("early", { startedAt: "2026-09-29T09:00:00.000Z" }),
        ev("other-member", { memberId: "ally", startedAt: "2026-09-29T10:00:00.000Z" }),
        ev("yesterday", { startedAt: "2026-09-28T10:00:00.000Z" }),
      ],
      "me",
      "2026-09-29",
      "UTC",
    );
    expect(out.map((e) => e.id)).toEqual(["early", "late"]);
  });

  it("buckets a timestamp by the household zone, not UTC", () => {
    const e = ev("night", { startedAt: "2026-09-30T02:30:00.000Z" }); // 10:30 PM on the 29th, New York
    expect(eventsOnDayForMember([e], "me", "2026-09-29", "America/New_York")).toHaveLength(1);
    expect(eventsOnDayForMember([e], "me", "2026-09-29", "UTC")).toHaveLength(0);
  });

  it("uses startDate for date-only events and drops medication events", () => {
    const out = eventsOnDayForMember(
      [ev("appt", { type: "appointment", startDate: "2026-09-29" }), ev("dose", { type: "medication", startDate: "2026-09-29" })],
      "me",
      "2026-09-29",
      "UTC",
    );
    expect(out.map((e) => e.id)).toEqual(["appt"]);
  });
});

describe("painDraftsForRegions", () => {
  it("pre-selects the check's regions at the severity a tap on the map starts with", () => {
    expect(painDraftsForRegions(["chest", "neck_front"]).map((d) => [d.region, d.severity])).toEqual([
      ["chest", 5],
      ["neck_front", 5],
    ]);
  });

  it("ignores names that are not body regions, including ones every object inherits", () => {
    expect(
      painDraftsForRegions(["toString", "constructor", "__proto__", "hasOwnProperty", "nope", "chest"]).map(
        (d) => d.region,
      ),
    ).toEqual(["chest"]);
  });

  it("is empty without regions", () => {
    expect(painDraftsForRegions(undefined)).toEqual([]);
  });
});

describe("readingDraftsForMetrics", () => {
  it("gives exactly the named metrics, in order, with their usual units", () => {
    expect(
      readingDraftsForMetrics(["heart_rate", "blood_pressure_systolic"]).map((d) => [d.metric, d.unit, d.value]),
    ).toEqual([
      ["heart_rate", "bpm", ""],
      ["blood_pressure_systolic", "mmHg", ""],
    ]);
  });

  it("falls back to the sheet's default rows when none (or none we know) are named", () => {
    const defaults = readingDraftsForMetrics(undefined).map((d) => d.metric);
    expect(defaults).toEqual(["blood_pressure_systolic", "blood_pressure_diastolic", "heart_rate"]);
    expect(readingDraftsForMetrics(["nope"]).map((d) => d.metric)).toEqual(defaults);
  });
});

describe("formatMedScheduleSummary / formatMedicationGroupOptionLabel", () => {
  const members = [
    { memberId: "m1", label: "Matt" },
    { memberId: "m2", label: "Ally" },
  ];

  it("formats scheduled times and interval durations", () => {
    expect(formatMedScheduleSummary("scheduled", { times: ["08:00", "20:00:00"] })).toBe("08:00, 20:00");
    expect(formatMedScheduleSummary("interval", { everyMinutes: 360 })).toBe("Every 6 hour(s)");
    expect(formatMedScheduleSummary("interval", { everyMinutes: 1440 })).toBe("Every 1 day(s)");
  });

  it("disambiguates duplicate group names with member label and schedule summary", () => {
    expect(
      formatMedicationGroupOptionLabel(
        { id: "g1", memberId: "m2", name: "Morning", scheduleKind: "scheduled", schedule: { times: ["08:00"] } },
        members,
      ),
    ).toBe("Morning · Ally (08:00)");

    expect(
      formatMedicationGroupOptionLabel(
        { id: "g1", memberId: "m1", name: "Morning", scheduleKind: "scheduled", schedule: { times: ["08:00"] } },
        [{ memberId: "m1", label: "Matt" }],
      ),
    ).toBe("Morning (08:00)");
  });
});

describe("filterMedicationDirectory", () => {
  const meds = [
    {
      id: "1",
      memberId: "m1",
      name: "Mestinon",
      dosage: "60 mg",
      instructions: "Take with food",
      scheduleKind: "scheduled",
      schedule: { times: ["08:00", "12:00", "16:00", "20:00"] },
      enabled: true,
      groupIds: ["g-morning", "g-evening"],
    },
    {
      id: "2",
      memberId: "m1",
      name: "Effexor",
      dosage: "150 mg",
      instructions: null,
      scheduleKind: "scheduled",
      schedule: { times: ["08:00"] },
      enabled: true,
      groupIds: ["g-morning"],
    },
    {
      id: "3",
      memberId: "m1",
      name: "Tylenol",
      dosage: "500 mg",
      instructions: "As needed for headache",
      scheduleKind: "prn",
      schedule: {},
      enabled: true,
      groupIds: [],
    },
    {
      id: "4",
      memberId: "m1",
      name: "Prednisone",
      dosage: "10 mg",
      instructions: null,
      scheduleKind: "scheduled",
      schedule: { times: ["09:00"] },
      enabled: false,
      groupIds: [],
    },
  ] as unknown as HealthMedication[];

  const groupNames = new Map([
    ["g-morning", "Morning"],
    ["g-evening", "Evening"],
  ]);

  it("includes both grouped and standalone medications in the 'all' view, sorted alphabetically", () => {
    expect(filterMedicationDirectory(meds, "all", "", groupNames).map((m) => m.name)).toEqual([
      "Effexor",
      "Mestinon",
      "Prednisone",
      "Tylenol",
    ]);
  });

  it("filters by grouped, standalone, prn, and paused", () => {
    expect(filterMedicationDirectory(meds, "grouped", "", groupNames).map((m) => m.name)).toEqual([
      "Effexor",
      "Mestinon",
    ]);
    expect(filterMedicationDirectory(meds, "standalone", "", groupNames).map((m) => m.name)).toEqual([
      "Prednisone",
      "Tylenol",
    ]);
    expect(filterMedicationDirectory(meds, "prn", "", groupNames).map((m) => m.name)).toEqual(["Tylenol"]);
    expect(filterMedicationDirectory(meds, "paused", "", groupNames).map((m) => m.name)).toEqual(["Prednisone"]);
  });

  it("matches search query against name, dosage, instructions, or group name", () => {
    expect(filterMedicationDirectory(meds, "all", "evening", groupNames).map((m) => m.name)).toEqual(["Mestinon"]);
    expect(filterMedicationDirectory(meds, "all", "150", groupNames).map((m) => m.name)).toEqual(["Effexor"]);
    expect(filterMedicationDirectory(meds, "all", "headache", groupNames).map((m) => m.name)).toEqual(["Tylenol"]);
  });
});
