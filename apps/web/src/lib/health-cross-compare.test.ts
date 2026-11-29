import { describe, expect, it } from "vitest";
import {
  buildCrossCompareCatalog,
  computeHiddenMedsForGroup,
  computeHiddenMedsForPreset,
  computeMetricCorrelation,
  type MedicationPickerItem,
} from "./health-cross-compare";
import type { HealthReportExport } from "./health-report-export";

describe("buildCrossCompareCatalog", () => {
  it("builds a unified catalog across vitals, sleep, steps, exercise, pain, nutrition, and medication adherence", () => {
    const report = {
      from: "2026-10-01",
      to: "2026-10-10",
      timezone: "America/Chicago",
      memberId: "m1",
      summary: {
        totalEvents: 5,
        ongoingCount: 0,
        activeMedications: 2,
        scheduledMedications: 1,
        prnMedications: 1,
        dosesLogged: 10,
      },
      eventsByType: [],
      eventsByMember: [],
      vitalsTrend: [
        {
          metric: "heart_rate",
          memberId: "m1",
          metricLabel: "Heart rate",
          points: [{ eventId: "e1", date: "2026-10-01", value: 72, unit: "bpm" }],
        },
      ],
      sleepTrend: [
        {
          memberId: "m1",
          memberLabel: "Matt",
          points: [
            {
              date: "2026-10-01",
              totalMinutes: 450,
              inBedMinutes: 480,
              lightMinutes: 240,
              deepMinutes: 120,
              remMinutes: 90,
              awakeMinutes: 30,
              score: 84,
            },
          ],
        },
      ],
      activityTrend: [
        {
          memberId: "m1",
          memberLabel: "Matt",
          points: [
            {
              date: "2026-10-01",
              steps: 8500,
              distanceKm: 6.2,
              activeMinutes: 42,
              caloriesActive: 310,
            },
          ],
        },
      ],
      exerciseTrend: {
        points: [{ weekStart: "2026-09-28", totalMinutes: 60, sessionCount: 2 }],
        dailyPoints: [{ date: "2026-10-01", totalMinutes: 30, sessionCount: 1 }],
      },
      painTrend: [
        {
          bodyRegion: "lower_back",
          bodyRegionLabel: "Lower back",
          points: [{ eventId: "p1", date: "2026-10-01", severity: 6 }],
        },
      ],
      nutritionTrend: {
        points: [
          {
            date: "2026-10-01",
            calories: 2100,
            proteinG: 140,
            carbsG: 210,
            fatG: 70,
            entryCount: 3,
          },
        ],
      },
      medicationAdherence: [],
      medicationDoseTrend: [
        {
          medicationId: "med1",
          name: "Mestinon",
          memberId: "m1",
          scheduleKind: "scheduled",
          points: [{ date: "2026-10-01", taken: 3, skipped: 0, missed: 1, pending: 0, prn: 0 }],
        },
      ],
      prnFrequency: [{ date: "2026-10-01", memberId: "m1", memberLabel: "Matt", count: 2 }],
      eventHistory: [],
      medicationLogHistory: [],
    } as unknown as HealthReportExport;

    const catalog = buildCrossCompareCatalog(report);
    const keys = catalog.map((c) => `${c.category}:${c.title}`);
    expect(keys).toEqual([
      "vitals:Heart rate",
      "sleep:Sleep duration",
      "sleep:Sleep score",
      "sleep:Deep & REM sleep",
      "activity:Daily steps",
      "activity:Active minutes (watch)",
      "exercise:Exercise duration",
      "pain:Pain severity (overall)",
      "pain:Pain: Lower back",
      "nutrition:Daily calories",
      "nutrition:Daily macros (Protein / Carbs / Fat)",
      "medications:Daily scheduled adherence",
      "medications:As-needed (PRN) doses logged",
    ]);

    const adherenceMetric = catalog.find((c) => c.category === "medications" && c.unit === "%")!;
    expect(adherenceMetric.rows).toEqual([{ date: "2026-10-01", value: 75 }]);
  });
});

describe("computeMetricCorrelation", () => {
  const sleepMetric = {
    title: "Sleep duration",
    primaryValueKey: "value",
    rows: [
      { date: "2026-10-01", value: 5 },
      { date: "2026-10-02", value: 6 },
      { date: "2026-10-03", value: 7 },
      { date: "2026-10-04", value: 8 },
    ],
  };
  const painSameDay = {
    title: "Pain severity",
    primaryValueKey: "value",
    rows: [
      { date: "2026-10-01", value: 8 },
      { date: "2026-10-02", value: 6 },
      { date: "2026-10-03", value: 4 },
      { date: "2026-10-04", value: 2 },
    ],
  };

  it("computes same-day negative correlation accurately", () => {
    const res = computeMetricCorrelation(sleepMetric, painSameDay, 0);
    expect(res.r).toBe(-1);
    expect(res.pairedDays).toBe(4);
    expect(res.strength).toBe("strong");
    expect(res.direction).toBe("negative");
    expect(res.summary).toContain("Strong negative correlation");
  });

  it("supports +1 day lag correlation (day N vs. day N+1)", () => {
    const nextDayPain = {
      title: "Pain severity",
      primaryValueKey: "value",
      rows: [
        { date: "2026-10-02", value: 8 },
        { date: "2026-10-03", value: 6 },
        { date: "2026-10-04", value: 4 },
        { date: "2026-10-05", value: 2 },
      ],
    };
    const res = computeMetricCorrelation(sleepMetric, nextDayPain, 1);
    expect(res.r).toBe(-1);
    expect(res.pairedDays).toBe(4);
    expect(res.lagDays).toBe(1);
    expect(res.summary).toContain("on the following day");
  });

  it("returns null r when fewer than 3 overlapping days exist", () => {
    const sparse = {
      title: "Weight",
      primaryValueKey: "value",
      rows: [
        { date: "2026-10-01", value: 180 },
        { date: "2026-10-02", value: 179 },
      ],
    };
    const res = computeMetricCorrelation(sleepMetric, sparse, 0);
    expect(res.r).toBeNull();
    expect(res.pairedDays).toBe(2);
    expect(res.strength).toBe("none");
  });
});

describe("computeHiddenMedsForPreset / computeHiddenMedsForGroup", () => {
  const meds: MedicationPickerItem[] = [
    {
      medicationId: "m1",
      name: "Mestinon",
      memberId: "mem1",
      scheduleKind: "scheduled",
      enabled: true,
      groupIds: ["g-morning", "g-evening"],
    },
    {
      medicationId: "m2",
      name: "Effexor",
      memberId: "mem1",
      scheduleKind: "scheduled",
      enabled: true,
      groupIds: ["g-morning"],
    },
    {
      medicationId: "m3",
      name: "Ibuprofen",
      memberId: "mem1",
      scheduleKind: "prn",
      enabled: true,
      groupIds: [],
    },
    {
      medicationId: "m4",
      name: "Old Steroid",
      memberId: "mem1",
      scheduleKind: "scheduled",
      enabled: false,
      groupIds: [],
    },
  ];

  it("computes hidden medication IDs for Select All, Clear All, Scheduled, PRN, Active, and Changed presets", () => {
    expect(computeHiddenMedsForPreset(meds, "all")).toEqual([]);
    expect(computeHiddenMedsForPreset(meds, "none")).toEqual(["m1", "m2", "m3", "m4"]);
    expect(computeHiddenMedsForPreset(meds, "scheduled")).toEqual(["m3"]);
    expect(computeHiddenMedsForPreset(meds, "prn")).toEqual(["m1", "m2", "m4"]);
    expect(computeHiddenMedsForPreset(meds, "active")).toEqual(["m4"]);
    expect(computeHiddenMedsForPreset(meds, "changed", [{ medicationId: "m2" }])).toEqual(["m1", "m3", "m4"]);
  });

  it("isolates medications belonging to a specific medication group", () => {
    expect(computeHiddenMedsForGroup(meds, "g-morning")).toEqual(["m3", "m4"]);
    expect(computeHiddenMedsForGroup(meds, "g-evening")).toEqual(["m2", "m3", "m4"]);
  });
});
