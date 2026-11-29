"use client";

import { useEffect, useMemo, useState } from "react";
import type { HealthReportExport } from "../../lib/health-report-export";
import {
  CROSS_COMPARE_CATEGORY_LABELS,
  buildCrossCompareCatalog,
  computeHiddenMedsForGroup,
  computeHiddenMedsForPreset,
  computeMetricCorrelation,
  type CrossCompareCategory,
  type CrossCompareMetric,
} from "../../lib/health-cross-compare";
import { doseDaySummary, timelineDays, timelineReadingRows } from "../../lib/medication-vitals-timeline";
import { MARKER_VERB } from "../../lib/vitals-medication-overlay";
import { todayIsoInTimeZone } from "../../lib/household-date";
import { MedicationComparison } from "./HealthTrendCharts";
import { LazyTrendLineChart } from "../charts/lazy";
import { Badge, Button, Card, CardBody, Checkbox, Input, SectionHeader, Select } from "../ui";
import { formatReportDate, ReportTable } from "../reports/HealthOverviewReportBody";

const HIDDEN_MEDS_STORAGE_PREFIX = "domi.health.trends.hiddenMeds.v1.";

function loadPersistedHiddenMeds(memberId: string): string[] | null {
  if (typeof window === "undefined" || !memberId) return null;
  try {
    const raw = window.sessionStorage.getItem(`${HIDDEN_MEDS_STORAGE_PREFIX}${memberId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : null;
  } catch {
    return null;
  }
}

function savePersistedHiddenMeds(memberId: string, hiddenMeds: string[]) {
  if (typeof window === "undefined" || !memberId) return;
  try {
    window.sessionStorage.setItem(`${HIDDEN_MEDS_STORAGE_PREFIX}${memberId}`, JSON.stringify(hiddenMeds));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

function groupCatalogByCategory(catalog: CrossCompareMetric[]) {
  const byCat = new Map<CrossCompareCategory, CrossCompareMetric[]>();
  for (const item of catalog) {
    const list = byCat.get(item.category) ?? [];
    list.push(item);
    byCat.set(item.category, list);
  }
  return [...byCat.entries()];
}

export function VitalsMedicationExplorer({ report }: { report: HealthReportExport }) {
  const catalog = useMemo(() => buildCrossCompareCatalog(report), [report]);
  const groupedCatalog = useMemo(() => groupCatalogByCategory(catalog), [catalog]);

  const [chartKey, setChartKey] = useState("");
  const [compareKey, setCompareKey] = useState("");
  const [lagDays, setLagDays] = useState<0 | 1>(0);
  const chart = catalog.find((c) => c.key === chartKey) ?? catalog[0];
  const compareChart =
    compareKey && compareKey !== chart?.key ? (catalog.find((c) => c.key === compareKey) ?? null) : null;

  const memberId =
    chart?.memberId ??
    report.memberId ??
    report.medicationDoseTrend?.[0]?.memberId ??
    report.medicationAdherence?.[0]?.memberId ??
    "";

  const [selectedDay, setSelectedDay] = useState("");
  const [hiddenMeds, setHiddenMeds] = useState<string[]>(() => loadPersistedHiddenMeds(memberId) ?? []);
  const [medSearch, setMedSearch] = useState("");
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string | null>(null);
  const [windowSize, setWindowSize] = useState(14);
  const [windowEnd, setWindowEnd] = useState(report.to);

  useEffect(() => {
    setWindowEnd(report.to);
  }, [report.to]);

  useEffect(() => {
    const persisted = loadPersistedHiddenMeds(memberId);
    if (persisted !== null) {
      setHiddenMeds(persisted);
    } else {
      setHiddenMeds([]);
    }
    setSelectedGroupFilter(null);
  }, [memberId]);

  function updateHiddenMeds(next: string[] | ((prev: string[]) => string[])) {
    setHiddenMeds((prev) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      savePersistedHiddenMeds(memberId, resolved);
      return resolved;
    });
  }

  const allMeds = useMemo(
    () =>
      (report.medicationDoseTrend ?? []).filter((m) => !memberId || m.memberId === memberId),
    [report.medicationDoseTrend, memberId],
  );
  const memberGroups = useMemo(
    () =>
      (report.medicationGroups ?? []).filter((g) => !memberId || g.memberId === memberId),
    [report.medicationGroups, memberId],
  );
  const allMarkersForMember = useMemo(
    () =>
      (report.medicationMarkers ?? []).filter((m) => !memberId || m.memberId === memberId),
    [report.medicationMarkers, memberId],
  );

  const correlation = useMemo(() => {
    if (!chart || !compareChart) return null;
    return computeMetricCorrelation(chart, compareChart, lagDays);
  }, [chart, compareChart, lagDays]);

  if (!chart && allMeds.length === 0) return null;

  const allDays = timelineDays(report.from, report.to);
  const endIndex = allDays.includes(windowEnd) ? allDays.indexOf(windowEnd) : allDays.length - 1;
  const startIndex = Math.max(0, endIndex - windowSize + 1);
  const days = allDays.slice(startIndex, endIndex + 1);

  const primaryRows = chart ? timelineReadingRows(chart, days, report.timezone) : [];
  const compareRows = compareChart ? timelineReadingRows(compareChart, days, report.timezone) : [];

  // Merge primary and optional comparison series into a unified timeline dataset.
  // Secondary series keys are prefixed with `cmp__` and assigned to the right Y axis.
  const combinedSeries = [
    ...(chart?.series.map((s) => ({
      key: s.key,
      label: compareChart ? `${s.label} (${chart.unit})` : s.label,
      yAxisId: "left" as const,
      unit: chart.unit,
    })) ?? []),
    ...(compareChart?.series.map((s) => ({
      key: `cmp__${s.key}`,
      label: `${s.label} (${compareChart.unit})`,
      yAxisId: "right" as const,
      unit: compareChart.unit,
    })) ?? []),
  ];

  const nullDefaults = Object.fromEntries(combinedSeries.map((s) => [s.key, null]));
  const rowsByX = new Map<string, Record<string, string | number | null>>();
  for (const r of primaryRows) {
    const rowKey = `${r.date}::${r.x.toFixed(4)}`;
    rowsByX.set(rowKey, {
      ...nullDefaults,
      ...r,
      whenLabel: r.whenLabel ?? formatReportDate(r.date),
    });
  }
  for (const r of compareRows) {
    const rowKey = `${r.date}::${r.x.toFixed(4)}`;
    const existing = rowsByX.get(rowKey) ?? {
      ...nullDefaults,
      date: r.date,
      x: r.x,
      whenLabel: r.whenLabel ?? formatReportDate(r.date),
    };
    for (const s of compareChart?.series ?? []) {
      existing[`cmp__${s.key}`] = r[s.key] ?? null;
    }
    rowsByX.set(rowKey, existing);
  }
  const mergedRows = [...rowsByX.values()].sort((a, b) => Number(a.x ?? 0) - Number(b.x ?? 0));
  const plottedRows = mergedRows.length
    ? mergedRows
    : days.map((date, i) => ({
        ...nullDefaults,
        date,
        x: i + 0.5,
        whenLabel: formatReportDate(date),
      }));

  const visibleMeds = allMeds.filter((m) => !hiddenMeds.includes(m.medicationId));
  const filteredPickerMeds = medSearch.trim()
    ? allMeds.filter((m) => m.name.toLowerCase().includes(medSearch.trim().toLowerCase()))
    : allMeds;
  const markers = allMarkersForMember.filter((m) => !hiddenMeds.includes(m.medicationId));

  const day = days.includes(selectedDay)
    ? selectedDay
    : mergedRows[mergedRows.length - 1]?.date
      ? String(mergedRows[mergedRows.length - 1]!.date)
      : (days[days.length - 1] ?? "");
  const readings = chart ? chart.rows.filter((r) => r.date === day) : [];
  const compareReadings = compareChart ? compareChart.rows.filter((r) => r.date === day) : [];
  const changes = markers.filter((m) => m.date === day);
  const logs = report.medicationLogHistory.filter(
    (l) =>
      (!memberId || l.memberId === memberId) &&
      !hiddenMeds.includes(l.medicationId ?? "") &&
      todayIsoInTimeZone(report.timezone, new Date(l.scheduledAt ?? l.loggedAt)) === day,
  );
  const markerDays = [...new Set(markers.filter((m) => days.includes(m.date)).map((m) => m.date))];
  const chartWidth = Math.max(280, days.length * 28);

  const pointColor = (p: (typeof allMeds)[number]["points"][number] | undefined) => {
    if (!p) return "transparent";
    if (p.missed) return "var(--color-danger)";
    if (p.skipped) return "var(--color-warning)";
    if (p.taken || p.prn) return "var(--color-success)";
    return "var(--color-text-muted)";
  };

  const formatTooltipValue = (value: number | string, seriesName?: string) => {
    const match = combinedSeries.find((s) => s.label === seriesName);
    const unit = match?.unit ?? chart?.unit ?? "";
    return unit ? `${value} ${unit}` : String(value);
  };

  const scheduledCount = allMeds.filter((m) => m.scheduleKind === "scheduled").length;
  const prnCount = allMeds.filter((m) => m.scheduleKind === "prn" || m.scheduleKind === "otc").length;
  const changedMedCount = new Set(allMarkersForMember.map((m) => m.medicationId)).size;

  return (
    <Card>
      <CardBody className="space-y-4">
        <SectionHeader title="Cross-compare & correlation explorer" />
        <p className="text-sm text-[var(--color-text-muted)]">
          Overlay and compare any tracked health series (vitals, sleep, steps, exercise, pain, nutrition, or
          adherence) alongside daily medication doses and changes. Select any point or dose square to inspect that day.
        </p>

        {chart ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Primary metric (left axis)</span>
              <Select value={chart.key} onChange={(e) => setChartKey(e.target.value)}>
                {groupedCatalog.map(([cat, items]) => (
                  <optgroup key={cat} label={CROSS_COMPARE_CATEGORY_LABELS[cat]}>
                    {items.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.title} ({c.unit})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </label>

            {catalog.length > 1 ? (
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Compare against (right axis)</span>
                <Select value={compareChart?.key ?? ""} onChange={(e) => setCompareKey(e.target.value)}>
                  <option value="">None (single metric)</option>
                  {groupedCatalog.map(([cat, items]) => {
                    const candidates = items.filter((c) => c.key !== chart.key);
                    if (candidates.length === 0) return null;
                    return (
                      <optgroup key={cat} label={CROSS_COMPARE_CATEGORY_LABELS[cat]}>
                        {candidates.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.title} ({c.unit})
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </Select>
              </label>
            ) : null}

            {compareChart ? (
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Correlation timing</span>
                <Select
                  value={String(lagDays)}
                  onChange={(e) => setLagDays(e.target.value === "1" ? 1 : 0)}
                >
                  <option value="0">Same day (day N vs. day N)</option>
                  <option value="1">Next-day effect (day N vs. day N+1)</option>
                </Select>
              </label>
            ) : null}
          </div>
        ) : null}

        {correlation ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  correlation.strength === "strong" || correlation.strength === "moderate"
                    ? "accent"
                    : "default"
                }
              >
                {correlation.r !== null ? `r = ${correlation.r.toFixed(2)}` : "Insufficient overlap"}
              </Badge>
              <span className="text-[var(--color-text)]">{correlation.summary}</span>
            </div>
            <span className="text-[var(--color-text-muted)]">
              Pattern only — does not establish causation
            </span>
          </div>
        ) : null}

        {allMeds.length > 0 ? (
          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[var(--color-text)]">
                  Medications to compare ({visibleMeds.length} of {allMeds.length} shown)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Bulk medication selection">
                <Button
                  size="sm"
                  variant={hiddenMeds.length === 0 ? "primary" : "secondary"}
                  onClick={() => {
                    setSelectedGroupFilter(null);
                    updateHiddenMeds(computeHiddenMedsForPreset(allMeds, "all"));
                  }}
                >
                  Select all
                </Button>
                <Button
                  size="sm"
                  variant={hiddenMeds.length === allMeds.length ? "primary" : "secondary"}
                  onClick={() => {
                    setSelectedGroupFilter(null);
                    updateHiddenMeds(computeHiddenMedsForPreset(allMeds, "none"));
                  }}
                >
                  Clear all
                </Button>
                {scheduledCount > 0 && scheduledCount < allMeds.length ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedGroupFilter(null);
                      updateHiddenMeds(computeHiddenMedsForPreset(allMeds, "scheduled"));
                    }}
                  >
                    Scheduled only ({scheduledCount})
                  </Button>
                ) : null}
                {prnCount > 0 && prnCount < allMeds.length ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedGroupFilter(null);
                      updateHiddenMeds(computeHiddenMedsForPreset(allMeds, "prn"));
                    }}
                  >
                    As-needed only ({prnCount})
                  </Button>
                ) : null}
                {changedMedCount > 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedGroupFilter(null);
                      updateHiddenMeds(
                        computeHiddenMedsForPreset(allMeds, "changed", allMarkersForMember),
                      );
                    }}
                  >
                    Changed in range ({changedMedCount})
                  </Button>
                ) : null}
              </div>
            </div>

            {memberGroups.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter medications by group">
                <span className="text-xs text-[var(--color-text-muted)]">By group:</span>
                {memberGroups.map((grp) => {
                  const active = selectedGroupFilter === grp.id;
                  return (
                    <Button
                      key={grp.id}
                      size="sm"
                      variant={active ? "primary" : "secondary"}
                      aria-pressed={active}
                      onClick={() => {
                        if (active) {
                          setSelectedGroupFilter(null);
                          updateHiddenMeds([]);
                        } else {
                          setSelectedGroupFilter(grp.id);
                          updateHiddenMeds(computeHiddenMedsForGroup(allMeds, grp.id));
                        }
                      }}
                    >
                      {grp.name}
                    </Button>
                  );
                })}
              </div>
            ) : null}

            {allMeds.length > 6 ? (
              <div className="max-w-xs">
                <Input
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Filter medication list…"
                  aria-label="Filter medication checkboxes"
                />
              </div>
            ) : null}

            <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
              <legend className="sr-only">Medications to compare</legend>
              {filteredPickerMeds.map((m) => {
                const isChecked = !hiddenMeds.includes(m.medicationId);
                const isSolo = visibleMeds.length === 1 && visibleMeds[0]?.medicationId === m.medicationId;
                return (
                  <div key={m.medicationId} className="inline-flex items-center gap-1.5 text-sm">
                    <label className="flex items-center gap-1.5">
                      <Checkbox
                        checked={isChecked}
                        onChange={(e) => {
                          setSelectedGroupFilter(null);
                          updateHiddenMeds((prev) =>
                            e.target.checked
                              ? prev.filter((id) => id !== m.medicationId)
                              : [...prev, m.medicationId],
                          );
                        }}
                      />
                      <span>{m.name}</span>
                    </label>
                    {allMeds.length > 1 ? (
                      <button
                        type="button"
                        title={isSolo ? "Show all medications" : `Show only ${m.name}`}
                        onClick={() => {
                          setSelectedGroupFilter(null);
                          if (isSolo) {
                            updateHiddenMeds([]);
                          } else {
                            updateHiddenMeds(
                              allMeds
                                .filter((other) => other.medicationId !== m.medicationId)
                                .map((other) => other.medicationId),
                            );
                          }
                        }}
                        className="rounded px-1 text-[11px] text-[var(--color-accent)] hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]"
                      >
                        {isSolo ? "all" : "only"}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </fieldset>
          </div>
        ) : null}

        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-sm">
            <span>Timeline window</span>
            <Select value={windowSize} onChange={(e) => setWindowSize(Number(e.target.value))}>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
            </Select>
          </label>
          <Button
            size="sm"
            variant="secondary"
            disabled={startIndex === 0}
            onClick={() =>
              setWindowEnd(allDays[Math.max(windowSize - 1, endIndex - windowSize)] ?? allDays[0]!)
            }
          >
            Earlier
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={endIndex === allDays.length - 1}
            onClick={() =>
              setWindowEnd(allDays[Math.min(allDays.length - 1, endIndex + windowSize)]!)
            }
          >
            Later
          </Button>
          <span className="py-2 text-xs text-[var(--color-text-muted)]">
            {formatReportDate(days[0] ?? "")} – {formatReportDate(days[days.length - 1] ?? "")}
          </span>
        </div>

        {chart && mergedRows.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">No readings recorded in this window.</p>
        ) : null}

        <div
          className="overflow-x-auto pb-2"
          tabIndex={0}
          aria-label="Health metrics and medication timeline; scroll horizontally for more dates"
        >
          <div style={{ minWidth: chartWidth }}>
            {chart ? (
              <div className="sm:ml-32">
                <LazyTrendLineChart
                  data={plottedRows}
                  series={combinedSeries}
                  xKey="x"
                  xDomain={[0, days.length || 1]}
                  xTicks={days.map((_, i) => i + 0.5)}
                  xTickFormatter={(v) => days[Math.floor(Number(v))]?.slice(5) ?? ""}
                  tooltipLabelKey="whenLabel"
                  valueFormatter={formatTooltipValue}
                  height={280}
                  autoScaleY
                  autoScaleRightY
                  onPointSelect={(row) => {
                    if (typeof row.date === "string") setSelectedDay(row.date);
                  }}
                  markers={markerDays.map((date) => ({ x: days.indexOf(date), label: "+/−" }))}
                />
              </div>
            ) : null}
            <div className="space-y-2">
              {visibleMeds.map((med) => (
                <div
                  key={med.medicationId}
                  className="grid items-center gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)]"
                >
                  <span className="pr-2 text-xs font-medium break-words">{med.name}</span>
                  <div
                    className="grid pl-10 pr-3"
                    style={{ gridTemplateColumns: `repeat(${days.length || 1}, minmax(0, 1fr))` }}
                  >
                    {days.map((date) => {
                      const point = med.points.find((p) => p.date === date);
                      return (
                        <button
                          key={date}
                          type="button"
                          aria-label={`${med.name}, ${formatReportDate(date)}: ${doseDaySummary(point)}`}
                          aria-pressed={day === date}
                          title={`${formatReportDate(date)}: ${doseDaySummary(point)}`}
                          onClick={() => setSelectedDay(date)}
                          className={`mx-auto h-7 w-full max-w-7 rounded-sm border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${day === date ? "border-[var(--color-text)]" : point ? "border-transparent" : "border-[var(--color-border)]"}`}
                          style={{ background: pointColor(point) }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-[var(--color-text-muted)]">
          Green: taken · Amber: skipped · Red: missed · Gray: pending · Empty: no dose or record · +/−: medication change
        </p>

        <div
          className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3"
          aria-live="polite"
        >
          <label className="block max-w-xs space-y-1 text-sm">
            <span className="font-medium">Inspect a day</span>
            <Select
              value={day}
              onChange={(e) => {
                setSelectedDay(e.target.value);
                if (!days.includes(e.target.value)) setWindowEnd(e.target.value);
              }}
            >
              {allDays.map((date) => (
                <option key={date} value={date}>
                  {formatReportDate(date)}
                </option>
              ))}
            </Select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 text-sm">
              <h3 className="font-medium">Metrics on {formatReportDate(day)}</h3>
              {readings.length ? (
                readings.map((r, i) => (
                  <p key={`primary:${r.at ?? r.date}:${i}`}>
                    {r.whenLabel ?? formatReportDate(r.date)} ·{" "}
                    {chart!.series
                      .map((s) => `${s.label}: ${r[s.key] == null ? "—" : `${r[s.key]} ${chart!.unit}`}`)
                      .join(" · ")}
                  </p>
                ))
              ) : (
                <p className="text-[var(--color-text-muted)]">
                  No {chart?.title.toLowerCase() ?? "primary"} readings recorded this day.
                </p>
              )}
              {compareChart ? (
                compareReadings.length ? (
                  compareReadings.map((r, i) => (
                    <p key={`cmp:${r.at ?? r.date}:${i}`}>
                      {r.whenLabel ?? formatReportDate(r.date)} ·{" "}
                      {compareChart.series
                        .map(
                          (s) =>
                            `${s.label}: ${r[s.key] == null ? "—" : `${r[s.key]} ${compareChart.unit}`}`,
                        )
                        .join(" · ")}
                    </p>
                  ))
                ) : (
                  <p className="text-[var(--color-text-muted)]">
                    No {compareChart.title.toLowerCase()} readings recorded this day.
                  </p>
                )
              ) : null}
            </div>
            <div className="space-y-1 text-sm">
              <h3 className="font-medium">Medication doses and changes</h3>
              {visibleMeds.map((m) => (
                <p key={m.medicationId}>
                  {m.name}: {doseDaySummary(m.points.find((p) => p.date === day))}
                </p>
              ))}
              {changes.map((m) => (
                <p key={`${m.medicationId}:${m.kind}`}>
                  {MARKER_VERB[m.kind]} {m.name}
                </p>
              ))}
              {!visibleMeds.length && !changes.length ? (
                <p className="text-[var(--color-text-muted)]">No medication data selected for this day.</p>
              ) : null}
            </div>
          </div>
        </div>

        {logs.length ? (
          <details className="text-sm">
            <summary className="cursor-pointer">
              Dose times for {formatReportDate(day)} ({logs.length})
            </summary>
            <ul className="mt-2 space-y-1">
              {logs.map((l) => (
                <li key={l.id}>
                  {l.medicationName}: {l.status} · logged {l.loggedAtLabel ?? l.loggedAt}
                  {l.scheduledAt ? ` · scheduled ${l.scheduledAtLabel ?? l.scheduledAt}` : " · as needed"}
                </li>
              ))}
            </ul>
            {report.medicationLogHistory.length >= 500 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                Dose time details are limited to the most recent 500 records in this range. Daily dose counts
                above use the full range.
              </p>
            ) : null}
          </details>
        ) : null}

        {chart ? <MedicationComparison chart={chart} markers={markers} /> : null}
        {compareChart ? <MedicationComparison chart={compareChart} markers={markers} /> : null}

        <p className="text-xs text-[var(--color-text-muted)]">
          Timing can suggest a pattern; it does not establish a cause.
        </p>
        <details className="text-xs text-[var(--color-text-muted)]">
          <summary className="cursor-pointer">How to read this comparison</summary>
          <p className="mt-2">
            Mixed days show missed doses first, then skipped. Interval and as-needed medications show logged
            doses only; missing records are not treated as missed doses. Scheduled dose expectations use the
            recorded schedule and pauses; dose edits have no version history. Lines join recorded readings
            across gaps; they do not add measurements on days without readings.
          </p>
        </details>
        {chart ? (
          <ReportTable
            columns={["When", ...chart.series.map((s) => s.label)]}
            rows={chart.rows.map((r) => [
              r.whenLabel ?? formatReportDate(r.date),
              ...chart.series.map((s) => (r[s.key] == null ? "—" : `${r[s.key]} ${chart.unit}`)),
            ])}
          />
        ) : null}
      </CardBody>
    </Card>
  );
}
