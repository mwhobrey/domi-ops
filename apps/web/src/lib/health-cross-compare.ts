import type { HealthReportExport, MedicationMarker } from "./health-report-export";
import { buildVitalsCharts, type VitalsChart } from "./vitals-trend-charts";

export type CrossCompareCategory =
  | "vitals"
  | "sleep"
  | "activity"
  | "exercise"
  | "pain"
  | "nutrition"
  | "medications";

export const CROSS_COMPARE_CATEGORY_LABELS: Record<CrossCompareCategory, string> = {
  vitals: "Vitals",
  sleep: "Sleep",
  activity: "Watch Activity",
  exercise: "Exercise",
  pain: "Pain",
  nutrition: "Nutrition",
  medications: "Medication Adherence & PRN",
};

/**
 * A normalized chartable series extracted from HealthReportExport.
 * Matches VitalsChart's shape so timelineReadingRows, beforeAfter, and MedicationComparison work on every metric!
 */
export type CrossCompareMetric = VitalsChart & {
  category: CrossCompareCategory;
  /** Key of the primary numeric series used for correlation math (e.g. "value" or "systolic"). */
  primaryValueKey: string;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function inferMemberId(report: HealthReportExport): string | undefined {
  return (
    report.memberId ??
    report.vitalsTrend?.[0]?.memberId ??
    report.sleepTrend?.[0]?.memberId ??
    report.activityTrend?.[0]?.memberId ??
    report.medicationDoseTrend?.[0]?.memberId ??
    report.medicationAdherence?.[0]?.memberId ??
    report.prnFrequency?.[0]?.memberId ??
    undefined
  );
}

/**
 * Builds the full catalog of trackable continuous/daily metrics present in a HealthReportExport:
 * - Vitals (Blood Pressure, Heart Rate, Weight, SpO2, Temperature, Glucose, etc.)
 * - Sleep (Duration in hours, Sleep Score, Deep/REM sleep hours)
 * - Watch Activity (Daily steps, Active minutes)
 * - Exercise (Daily exercise minutes, or weekly volume when daily is absent)
 * - Pain (Overall average/max pain severity, plus per-body-region pain severity)
 * - Nutrition (Daily calories, Protein, Carbs, Fat)
 * - Medications (Daily scheduled adherence %, As-needed / PRN doses logged)
 */
export function buildCrossCompareCatalog(report: HealthReportExport): CrossCompareMetric[] {
  const catalog: CrossCompareMetric[] = [];
  const defaultMemberId = inferMemberId(report);

  // 1. Vitals
  for (const vc of buildVitalsCharts(report.vitalsTrend ?? [])) {
    catalog.push({
      ...vc,
      memberId: vc.memberId ?? defaultMemberId,
      category: "vitals",
      primaryValueKey: vc.series[0]?.key ?? "value",
    });
  }

  // 2. Sleep
  for (const sleep of report.sleepTrend ?? []) {
    if (sleep.points.length === 0) continue;
    const memberId = sleep.memberId || defaultMemberId;
    const hoursRows = sleep.points.map((p) => ({
      date: p.date,
      value: round1(p.totalMinutes / 60),
    }));
    catalog.push({
      key: `sleep_hours::${memberId ?? ""}`,
      ...(memberId ? { memberId } : {}),
      category: "sleep",
      title: "Sleep duration",
      unit: "h",
      readingCount: hoursRows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "Hours asleep" }],
      rows: hoursRows,
    });

    const scoreRows = sleep.points
      .filter((p) => p.score != null)
      .map((p) => ({ date: p.date, value: p.score! }));
    if (scoreRows.length > 0) {
      catalog.push({
        key: `sleep_score::${memberId ?? ""}`,
        ...(memberId ? { memberId } : {}),
        category: "sleep",
        title: "Sleep score",
        unit: "pts",
        readingCount: scoreRows.length,
        primaryValueKey: "value",
        series: [{ key: "value", label: "Sleep score" }],
        rows: scoreRows,
      });
    }

    const stageRows = sleep.points
      .filter((p) => p.deepMinutes != null || p.remMinutes != null)
      .map((p) => ({
        date: p.date,
        deep: p.deepMinutes != null ? round1(p.deepMinutes / 60) : null,
        rem: p.remMinutes != null ? round1(p.remMinutes / 60) : null,
      }));
    if (stageRows.length > 0) {
      catalog.push({
        key: `sleep_stages::${memberId ?? ""}`,
        ...(memberId ? { memberId } : {}),
        category: "sleep",
        title: "Deep & REM sleep",
        unit: "h",
        readingCount: stageRows.length,
        primaryValueKey: "deep",
        series: [
          { key: "deep", label: "Deep sleep" },
          { key: "rem", label: "REM sleep" },
        ],
        rows: stageRows,
      });
    }
  }

  // 3. Watch Activity (Steps & Active minutes)
  for (const act of report.activityTrend ?? []) {
    if (act.points.length === 0) continue;
    const memberId = act.memberId || defaultMemberId;
    const stepRows = act.points.map((p) => ({ date: p.date, value: p.steps }));
    catalog.push({
      key: `activity_steps::${memberId ?? ""}`,
      ...(memberId ? { memberId } : {}),
      category: "activity",
      title: "Daily steps",
      unit: "steps",
      readingCount: stepRows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "Steps" }],
      rows: stepRows,
    });

    const activeMinRows = act.points
      .filter((p) => p.activeMinutes != null)
      .map((p) => ({ date: p.date, value: p.activeMinutes! }));
    if (activeMinRows.length > 0) {
      catalog.push({
        key: `activity_minutes::${memberId ?? ""}`,
        ...(memberId ? { memberId } : {}),
        category: "activity",
        title: "Active minutes (watch)",
        unit: "min",
        readingCount: activeMinRows.length,
        primaryValueKey: "value",
        series: [{ key: "value", label: "Active minutes" }],
        rows: activeMinRows,
      });
    }
  }

  // 4. Logged Exercise
  const exerciseDaily = report.exerciseTrend?.dailyPoints ?? [];
  const exerciseWeekly = report.exerciseTrend?.points ?? [];
  if (exerciseDaily.length > 0) {
    const rows = exerciseDaily.map((p) => ({ date: p.date, value: p.totalMinutes }));
    catalog.push({
      key: `exercise_daily::${defaultMemberId ?? ""}`,
      ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
      category: "exercise",
      title: "Exercise duration",
      unit: "min",
      readingCount: rows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "Exercise minutes" }],
      rows,
    });
  } else if (exerciseWeekly.length > 0) {
    const rows = exerciseWeekly.map((p) => ({ date: p.weekStart, value: p.totalMinutes }));
    catalog.push({
      key: `exercise_weekly::${defaultMemberId ?? ""}`,
      ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
      category: "exercise",
      title: "Weekly exercise volume",
      unit: "min",
      readingCount: rows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "Weekly minutes" }],
      rows,
    });
  }

  // 5. Pain Severity (Overall + Per Body Region)
  const painTrend = report.painTrend ?? [];
  if (painTrend.length > 0) {
    const byDate = new Map<string, number[]>();
    for (const region of painTrend) {
      for (const p of region.points) {
        const list = byDate.get(p.date) ?? [];
        list.push(p.severity);
        byDate.set(p.date, list);
      }
    }
    const overallRows = [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({
        date,
        avg: round1(vals.reduce((a, b) => a + b, 0) / vals.length),
        peak: Math.max(...vals),
      }));
    if (overallRows.length > 0) {
      catalog.push({
        key: `pain_overall::${defaultMemberId ?? ""}`,
        ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
        category: "pain",
        title: "Pain severity (overall)",
        unit: "/10",
        readingCount: overallRows.length,
        primaryValueKey: "avg",
        series: [
          { key: "avg", label: "Average pain" },
          { key: "peak", label: "Peak pain" },
        ],
        rows: overallRows,
      });
    }
    for (const region of painTrend) {
      if (region.points.length === 0) continue;
      const rows = region.points.map((p) => ({ date: p.date, value: p.severity }));
      catalog.push({
        key: `pain_region::${region.bodyRegion}::${defaultMemberId ?? ""}`,
        ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
        category: "pain",
        title: `Pain: ${region.bodyRegionLabel}`,
        unit: "/10",
        readingCount: rows.length,
        primaryValueKey: "value",
        series: [{ key: "value", label: region.bodyRegionLabel }],
        rows,
      });
    }
  }

  // 6. Nutrition (Calories & Macros)
  const nutritionPoints = report.nutritionTrend?.points ?? [];
  if (nutritionPoints.length > 0) {
    const calRows = nutritionPoints.map((p) => ({ date: p.date, value: p.calories }));
    catalog.push({
      key: `nutrition_calories::${defaultMemberId ?? ""}`,
      ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
      category: "nutrition",
      title: "Daily calories",
      unit: "cal",
      readingCount: calRows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "Calories" }],
      rows: calRows,
    });

    const macroRows = nutritionPoints.map((p) => ({
      date: p.date,
      proteinG: p.proteinG,
      carbsG: p.carbsG,
      fatG: p.fatG,
    }));
    catalog.push({
      key: `nutrition_macros::${defaultMemberId ?? ""}`,
      ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
      category: "nutrition",
      title: "Daily macros (Protein / Carbs / Fat)",
      unit: "g",
      readingCount: macroRows.length,
      primaryValueKey: "proteinG",
      series: [
        { key: "proteinG", label: "Protein" },
        { key: "carbsG", label: "Carbs" },
        { key: "fatG", label: "Fat" },
      ],
      rows: macroRows,
    });
  }

  // 7. Medication Adherence % & PRN Doses by Day
  const medDoseTrends = report.medicationDoseTrend ?? [];
  if (medDoseTrends.length > 0) {
    const dayAdherence = new Map<string, { taken: number; due: number }>();
    for (const med of medDoseTrends) {
      if (med.scheduleKind !== "scheduled") continue;
      for (const p of med.points) {
        const due = p.taken + p.skipped + p.missed;
        if (due === 0) continue;
        const cur = dayAdherence.get(p.date) ?? { taken: 0, due: 0 };
        cur.taken += p.taken;
        cur.due += due;
        dayAdherence.set(p.date, cur);
      }
    }
    const adherenceRows = [...dayAdherence.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, { taken, due }]) => ({
        date,
        value: Math.round((taken / due) * 100),
      }));
    if (adherenceRows.length > 0) {
      catalog.push({
        key: `med_adherence_pct::${defaultMemberId ?? ""}`,
        ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
        category: "medications",
        title: "Daily scheduled adherence",
        unit: "%",
        readingCount: adherenceRows.length,
        primaryValueKey: "value",
        series: [{ key: "value", label: "Scheduled doses taken" }],
        rows: adherenceRows,
      });
    }
  }

  const prnPoints = report.prnFrequency ?? [];
  if (prnPoints.length > 0) {
    const rows = prnPoints.map((p) => ({ date: p.date, value: p.count }));
    catalog.push({
      key: `med_prn_count::${defaultMemberId ?? ""}`,
      ...(defaultMemberId ? { memberId: defaultMemberId } : {}),
      category: "medications",
      title: "As-needed (PRN) doses logged",
      unit: "doses",
      readingCount: rows.length,
      primaryValueKey: "value",
      series: [{ key: "value", label: "As-needed doses" }],
      rows,
    });
  }

  return catalog;
}

/** Daily average value per date for a metric's primary series. */
export function dailyMetricMap(metric: Pick<CrossCompareMetric, "rows" | "primaryValueKey">): Map<string, number> {
  const buckets = new Map<string, number[]>();
  for (const row of metric.rows) {
    const raw = row[metric.primaryValueKey];
    if (typeof raw !== "number" || !Number.isFinite(raw)) continue;
    const list = buckets.get(row.date) ?? [];
    list.push(raw);
    buckets.set(row.date, list);
  }
  const out = new Map<string, number>();
  for (const [date, vals] of buckets.entries()) {
    out.set(date, round1(vals.reduce((a, b) => a + b, 0) / vals.length));
  }
  return out;
}

export type CorrelationResult = {
  r: number | null;
  pairedDays: number;
  strength: "none" | "weak" | "moderate" | "strong";
  direction: "positive" | "negative" | "flat";
  lagDays: 0 | 1;
  summary: string;
};

function shiftIsoDate(iso: string, deltaDays: number): string {
  const ms = Date.parse(`${iso}T12:00:00Z`);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Computes Pearson correlation between two daily metric series across overlapping dates (with optional +1 day lag
 * so users can inspect e.g. whether today's exercise or medication adherence correlates with tomorrow's pain or sleep).
 */
export function computeMetricCorrelation(
  primary: Pick<CrossCompareMetric, "rows" | "primaryValueKey" | "title">,
  secondary: Pick<CrossCompareMetric, "rows" | "primaryValueKey" | "title">,
  lagDays: 0 | 1 = 0,
): CorrelationResult {
  const mapA = dailyMetricMap(primary);
  const mapB = dailyMetricMap(secondary);
  const pairs: Array<[number, number]> = [];

  for (const [dateA, valA] of mapA.entries()) {
    const targetDateB = lagDays === 0 ? dateA : shiftIsoDate(dateA, lagDays);
    const valB = mapB.get(targetDateB);
    if (valB !== undefined) {
      pairs.push([valA, valB]);
    }
  }

  if (pairs.length < 3) {
    return {
      r: null,
      pairedDays: pairs.length,
      strength: "none",
      direction: "flat",
      lagDays,
      summary: `Need at least 3 overlapping days with both ${primary.title.toLowerCase()} and ${secondary.title.toLowerCase()} (${pairs.length} found).`,
    };
  }

  const n = pairs.length;
  const meanA = pairs.reduce((s, [a]) => s + a, 0) / n;
  const meanB = pairs.reduce((s, [, b]) => s + b, 0) / n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (const [a, b] of pairs) {
    const da = a - meanA;
    const db = b - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const denom = Math.sqrt(denA * denB);
  if (denom === 0) {
    return {
      r: 0,
      pairedDays: n,
      strength: "none",
      direction: "flat",
      lagDays,
      summary: `No variation across ${n} overlapping days.`,
    };
  }

  const r = Math.round((num / denom) * 100) / 100;
  const abs = Math.abs(r);
  const strength: CorrelationResult["strength"] =
    abs >= 0.65 ? "strong" : abs >= 0.35 ? "moderate" : abs >= 0.15 ? "weak" : "none";
  const direction: CorrelationResult["direction"] =
    abs < 0.15 ? "flat" : r > 0 ? "positive" : "negative";

  const lagPhrase = lagDays === 1 ? "on the following day" : "on the same day";
  let summary: string;
  if (strength === "none") {
    summary = `No clear linear relationship (r = ${r.toFixed(2)} across ${n} paired days ${lagPhrase}).`;
  } else {
    const dirWord = direction === "positive" ? "move in the same direction" : "move in opposite directions";
    summary = `${strength[0]!.toUpperCase()}${strength.slice(1)} ${direction} correlation (r = ${r.toFixed(2)} across ${n} paired days): ${primary.title} and ${secondary.title} tended to ${dirWord} ${lagPhrase}.`;
  }

  return { r, pairedDays: n, strength, direction, lagDays, summary };
}

export type MedicationPickerItem = {
  medicationId: string;
  name: string;
  memberId: string;
  scheduleKind: string;
  enabled?: boolean;
  groupIds?: string[];
};

export type MedicationBulkSelectionPreset =
  | "all"
  | "none"
  | "scheduled"
  | "prn"
  | "active"
  | "changed";

/**
 * Computes the `hiddenMeds` array (IDs of medications to hide) for a bulk preset or a medication group toggle.
 */
export function computeHiddenMedsForPreset(
  meds: readonly MedicationPickerItem[],
  preset: MedicationBulkSelectionPreset,
  markers: readonly Pick<MedicationMarker, "medicationId">[] = [],
): string[] {
  const changedIds = new Set(markers.map((m) => m.medicationId));
  return meds
    .filter((m) => {
      if (preset === "all") return false;
      if (preset === "none") return true;
      if (preset === "scheduled") return m.scheduleKind !== "scheduled";
      if (preset === "prn") return m.scheduleKind !== "prn" && m.scheduleKind !== "otc";
      if (preset === "active") return m.enabled === false;
      if (preset === "changed") return !changedIds.has(m.medicationId);
      return false;
    })
    .map((m) => m.medicationId);
}

/**
 * Selects only the medications belonging to `groupId` (or toggles that group's medications in/out).
 */
export function computeHiddenMedsForGroup(
  meds: readonly MedicationPickerItem[],
  groupId: string,
): string[] {
  return meds
    .filter((m) => !(m.groupIds ?? []).includes(groupId))
    .map((m) => m.medicationId);
}

/**
 * Quick date range presets relative to an ISO `today` date (`7d`, `14d`, `30d`, `90d`, `180d`, `365d`).
 */
export const TREND_DATE_RANGE_PRESETS = [
  { id: "7d", label: "7d", days: 7 },
  { id: "14d", label: "14d", days: 14 },
  { id: "30d", label: "30d", days: 30 },
  { id: "90d", label: "90d", days: 90 },
  { id: "6m", label: "6m", days: 180 },
  { id: "1y", label: "1y", days: 365 },
] as const;
