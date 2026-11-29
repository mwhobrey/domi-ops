export type HealthReportGroupBy = "date" | "eventType" | "none";

/**
 * A date range of `days` days ending on `today` (an ISO date, the household's own today). Done on
 * the calendar date itself rather than through a local Date, which can land on the wrong day near
 * midnight in zones far from UTC.
 */
export function rangeEndingOn(today: string, days = 30): { from: string; to: string } {
  const shifted = new Date(Date.parse(`${today}T12:00:00Z`) - days * 86_400_000);
  return { from: shifted.toISOString().slice(0, 10), to: today };
}

export type HealthReportFocus =
  | "overview"
  | "trends"
  | "medications"
  | "medications-today"
  | "medication-list"
  | "exercise"
  | "pain"
  | "nutrition"
  | "check-adherence"
  | "blood-pressure";

export interface HealthReportEventItem {
  id: string;
  title: string;
  type?: string;
  typeLabel: string;
  memberLabel: string;
  ongoing: boolean;
  startedAt: string | null;
  startedAtLabel?: string;
  localDate?: string | null;
  notes?: string | null;
}

export interface HealthTodayDoseRow {
  medicationId: string;
  medicationName: string;
  dosage: string | null;
  memberId: string;
  memberLabel: string;
  scheduleKind: string;
  status: string;
  statusLabel: string;
  scheduledAt: string | null;
  scheduledAtLabel: string;
  loggedAt: string | null;
  loggedAtLabel: string | null;
  notes: string | null;
}

export interface HealthMedicationListItem {
  id: string;
  name: string;
  dosage?: string | null;
  instructions?: string | null;
  scheduleKind: string;
  scheduleSummary?: string;
  memberId: string;
  memberLabel: string;
  enabled: boolean;
  groupIds?: string[];
  startDate?: string | null;
  endDate?: string | null;
}

export interface HealthReportMedicationGroup {
  id: string;
  name: string;
  memberId: string;
  memberLabel: string;
  scheduleKind: string;
  enabled: boolean;
}

export interface VitalsTrendEntry {
  metric: string;
  /** Present when the report covers more than one member (series are per member). */
  memberId?: string;
  metricLabel: string;
  points: {
    eventId: string;
    date: string;
    /** When the reading was taken (ISO instant); orders readings within a day. */
    at?: string;
    /** The same moment as the household reads it: "Oct 14, 8:56 AM". */
    whenLabel?: string;
    value: number;
    unit: string;
  }[];
}

export interface ExerciseTrendPoint {
  weekStart: string;
  totalMinutes: number;
  sessionCount: number;
}

export interface ExerciseDailyTrendPoint {
  date: string;
  totalMinutes: number;
  sessionCount: number;
}

export interface ExerciseByActivityEntry {
  activity: string;
  totalMinutes: number;
  sessionCount: number;
}

export interface PainTrendEntry {
  bodyRegion: string;
  bodyRegionLabel: string;
  points: { eventId: string; date: string; severity: number }[];
}

export interface PainByRegionEntry {
  bodyRegion: string;
  bodyRegionLabel: string;
  count: number;
}

export interface NutritionTrendPoint {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  entryCount: number;
}

/** A medication began, ended, paused or resumed on this local date (WHO-460). Dose changes are not recorded, so are not here. */
export interface MedicationMarker {
  medicationId: string;
  name: string;
  memberId: string;
  memberLabel: string;
  date: string;
  kind: "start" | "stop" | "pause" | "resume";
}

/** One person's daily steps and activity from a linked Withings watch or phone (WHO-465). */
export interface ActivityTrendEntry {
  memberId: string;
  memberLabel: string;
  points: {
    date: string;
    steps: number;
    distanceKm: number | null;
    activeMinutes: number | null;
    caloriesActive: number | null;
  }[];
}

/** One person's nightly sleep from a linked Withings watch or sleep mat (WHO-466). */
export interface SleepTrendEntry {
  memberId: string;
  memberLabel: string;
  points: {
    date: string;
    totalMinutes: number;
    inBedMinutes: number | null;
    lightMinutes: number | null;
    deepMinutes: number | null;
    remMinutes: number | null;
    awakeMinutes: number | null;
    score: number | null;
  }[];
}

export interface HealthReportExport {
  from: string;
  to: string;
  timezone: string;
  memberId?: string | null;
  eventType?: string | null;
  groupBy?: HealthReportGroupBy;
  medicationId?: string | null;
  scheduleKind?: string | null;
  summary: {
    totalEvents: number;
    ongoingCount: number;
    activeMedications: number;
    scheduledMedications: number;
    intervalMedications?: number;
    prnMedications: number;
    dosesLogged: number;
  };
  eventsByType: { type: string; label: string; count: number }[];
  eventsByMember: { memberId: string; label: string; count: number }[];
  vitalsTrend?: VitalsTrendEntry[];
  exerciseTrend?: { points: ExerciseTrendPoint[]; dailyPoints?: ExerciseDailyTrendPoint[] };
  exerciseByActivity?: ExerciseByActivityEntry[];
  painTrend?: PainTrendEntry[];
  painByRegion?: PainByRegionEntry[];
  nutritionTrend?: { points: NutritionTrendPoint[] };
  activityTrend?: ActivityTrendEntry[];
  sleepTrend?: SleepTrendEntry[];
  medicationAdherence: {
    medicationId: string;
    name: string;
    scheduleKind: string;
    memberId?: string;
    memberLabel?: string;
    taken: number;
    skipped: number;
    missed: number;
    pending?: number;
    expected?: number;
    prn: number;
    scheduledTotal: number;
    adherencePct: number | null;
  }[];
  medicationMarkers?: MedicationMarker[];
  medicationGroups?: HealthReportMedicationGroup[];
  medicationDoseTrend?: {
    medicationId: string;
    name: string;
    memberId: string;
    scheduleKind: string;
    enabled?: boolean;
    groupIds?: string[];
    points: { date: string; taken: number; skipped: number; missed: number; pending: number; prn: number }[];
  }[];
  prnFrequency?: { date: string; memberId: string; memberLabel: string; count: number }[];
  medications?: HealthMedicationListItem[];
  eventHistory: HealthReportEventItem[];
  eventGroups?: {
    key: string;
    label: string;
    events: HealthReportEventItem[];
  }[];
  medicationLogHistory: {
    id: string;
    medicationId?: string;
    memberId?: string;
    medicationName: string;
    memberLabel: string;
    status: string;
    loggedAt: string;
    loggedAtLabel?: string;
    scheduledAt: string | null;
    scheduledAtLabel?: string | null;
    prn: boolean;
    notes?: string | null;
  }[];
  todayDoses?: HealthTodayDoseRow[];
  todayDoseDate?: string;
  /** @deprecated Prefer eventHistory */
  recentEvents?: HealthReportEventItem[];
}

export const HEALTH_REPORT_EVENT_TYPES: { value: string; label: string }[] = [
  { value: "sickness", label: "Sickness" },
  { value: "injury", label: "Injury" },
  { value: "appointment", label: "Appointment" },
  { value: "symptom", label: "Symptom" },
  { value: "medication", label: "Medication" },
  { value: "vitals", label: "Vitals" },
  { value: "exercise", label: "Exercise" },
  { value: "pain", label: "Pain" },
  { value: "food_intake", label: "Meal" },
  { value: "other", label: "Other" },
];

export const HEALTH_REPORT_SCHEDULE_KINDS: { value: string; label: string }[] = [
  { value: "scheduled", label: "Scheduled" },
  { value: "interval", label: "Interval" },
  { value: "prn", label: "PRN" },
  { value: "otc", label: "OTC" },
];

export const HEALTH_REPORT_FOCUS_OPTIONS: { id: HealthReportFocus; label: string }[] = [
  { id: "overview", label: "Events" },
  { id: "trends", label: "Trends" },
  { id: "medications-today", label: "Today's doses" },
  { id: "medications", label: "Dose history" },
  { id: "medication-list", label: "Medication list" },
  { id: "exercise", label: "Exercise" },
  { id: "pain", label: "Pain" },
  { id: "nutrition", label: "Nutrition" },
  { id: "check-adherence", label: "Check adherence" },
  { id: "blood-pressure", label: "Blood pressure" },
];
