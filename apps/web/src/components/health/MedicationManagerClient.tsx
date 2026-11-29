"use client";

import { ContentSkeleton } from "../ContentSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiClient } from "../../lib/client-api";
import type { NoteShareMember } from "../NoteSharePicker";
import { NoteSharePicker } from "../NoteSharePicker";
import type { HealthAclGrants } from "../HealthPeopleAccessPanel";
import { CollapsibleHeader } from "./CollapsibleHeader";
import { HealthMedicationSheet } from "./HealthMedicationSheet";
import { PharmaciesSection } from "./PharmaciesSection";
import { OrganizerSection } from "./OrganizerSection";
import { SuppliesSection } from "./SuppliesSection";
import { pharmacyErrorMessage } from "./pharmacy-helpers";
import { SECTION_IDS, SECTION_LABELS, countLabel, type SectionId } from "./section-state";
import { supplyChip } from "./supply-helpers";
import { useSectionOpen } from "./use-section-open";
import {
  filterMedicationDirectory,
  formatMedScheduleSummary,
  isAsNeededMedScheduleKind,
  memberLabel,
  resolveDefaultMemberId,
  scheduleKindLabel,
  type MedicationDirectoryFilter,
} from "./health-helpers";
import type { HealthMedication } from "./health-types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
  EmptyState,
  Input,
  ListItem,
  SectionHeader,
  Select,
  Sheet,
} from "../ui";
import {
  MedScheduleEditor,
  medicationToScheduleDraft,
  scheduleDraftToRequestBody,
  type MedScheduleDraft,
} from "./MedScheduleEditor";

export interface MedicationGroup {
  id: string;
  memberId: string;
  name: string;
  scheduleKind: "scheduled" | "interval";
  schedule: Record<string, unknown>;
  reminderOffsets: number[];
  startDate: string | null;
  endDate: string | null;
  enabled: boolean;
  visibility: "household" | "private";
  sharedMemberIds?: string[];
  isOwnedByMe?: boolean;
  canEdit?: boolean;
  medications: HealthMedication[];
}

const scheduleSummary = formatMedScheduleSummary;

type TimelineChip = {
  key: string;
  hhmm: string;
  minutesOfDay: number;
  label: string;
  detail: string;
  kind: "group" | "medication";
};

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(":").map((n) => Number(n));
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function DayTimeline({ chips }: { chips: TimelineChip[] }) {
  if (chips.length === 0) {
    return <p className="text-sm text-[var(--color-text-muted)]">No fixed-time schedules yet.</p>;
  }
  return (
    <div className="space-y-1">
      <div className="relative h-14 rounded-lg bg-[var(--color-surface-secondary)]">
        {chips.map((chip) => (
          <div
            key={chip.key}
            title={`${chip.detail} · ${chip.hhmm}`}
            className={
              "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--color-surface)] " +
              (chip.kind === "group"
                ? "h-4 w-4 bg-[var(--color-accent)]"
                : "h-3 w-3 bg-[var(--color-text-muted)]")
            }
            style={{ left: `${(chip.minutesOfDay / 1440) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-[var(--color-text-muted)]">
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>12 AM</span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-[var(--color-text-muted)]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-full bg-[var(--color-accent)]" /> Group
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-text-muted)]" /> Individual
          medication
        </span>
      </div>
    </div>
  );
}

function MedGroupSheet({
  open,
  group,
  memberId,
  memberLabelText,
  members,
  candidateMedications,
  onClose,
  onSaved,
}: {
  open: boolean;
  group: MedicationGroup | null;
  memberId: string;
  memberLabelText: string;
  members: NoteShareMember[];
  /** Every medication for this member — scheduled/interval kind, whether currently grouped or not
   *  (a member medication currently in *this* group shows pre-checked; one in a *different*
   *  group is omitted, since moving it should happen from that other group's own sheet). */
  candidateMedications: HealthMedication[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(group?.name ?? "");
  const [scheduleDraft, setScheduleDraft] = useState<MedScheduleDraft>(() =>
    medicationToScheduleDraft(group ? { scheduleKind: group.scheduleKind, schedule: group.schedule } : null),
  );
  const [offsetsText, setOffsetsText] = useState(() => (group?.reminderOffsets ?? [0]).join(", "));
  const [enabled, setEnabled] = useState(group?.enabled ?? true);
  const [visibility, setVisibility] = useState<"household" | "private">(group?.visibility ?? "private");
  const [sharedMemberIds, setSharedMemberIds] = useState<string[]>(group?.sharedMemberIds ?? []);
  const [selectedMedIds, setSelectedMedIds] = useState<Set<string>>(
    () => new Set((group?.medications ?? []).map((m) => m.id)),
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(group?.name ?? "");
    setScheduleDraft(
      medicationToScheduleDraft(group ? { scheduleKind: group.scheduleKind, schedule: group.schedule } : null),
    );
    setOffsetsText((group?.reminderOffsets ?? [0]).join(", "));
    setEnabled(group?.enabled ?? true);
    setVisibility(group?.visibility ?? "private");
    setSharedMemberIds(group?.sharedMemberIds ?? []);
    setSelectedMedIds(new Set((group?.medications ?? []).map((m) => m.id)));
    setErr(null);
  }, [open, group]);

  // Groups are many-to-many — a medication already in other groups (e.g. its 8am dose grouped
  // elsewhere) is still eligible to also join this one for a different dose/time, so nothing
  // gets excluded here based on existing membership.
  const eligibleMeds = candidateMedications;

  // As the group's own times are set, surface ungrouped meds that already share one — the
  // actual point of grouping is consolidating pre-existing same-time reminders, so offer to
  // bulk-add them instead of making the user hunt through the checklist to remember which ones.
  const draftTimes = new Set(scheduleDraft.times.map((t) => t.slice(0, 5)));
  const matchingTimeMeds =
    scheduleDraft.scheduleKind === "scheduled" && draftTimes.size > 0
      ? eligibleMeds.filter(
          (m) =>
            m.scheduleKind === "scheduled" &&
            !selectedMedIds.has(m.id) &&
            (m.schedule.times ?? []).some((t) => draftTimes.has(t.slice(0, 5))),
        )
      : [];

  async function save() {
    if (!name.trim()) {
      setErr("Enter a name");
      return;
    }
    const scheduleResult = scheduleDraftToRequestBody(scheduleDraft);
    if (!scheduleResult.ok) {
      setErr(scheduleResult.error);
      return;
    }
    if (isAsNeededMedScheduleKind(scheduleResult.scheduleKind)) {
      setErr("Groups can't be as-needed — pick Scheduled or Every N.");
      return;
    }
    const reminderOffsets = offsetsText
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0);

    setBusy(true);
    setErr(null);
    try {
      const body = {
        memberId,
        name: name.trim(),
        scheduleKind: scheduleResult.scheduleKind,
        schedule: scheduleResult.schedule,
        reminderOffsets: reminderOffsets.length > 0 ? reminderOffsets : [0],
        enabled,
        visibility,
        sharedMemberIds: visibility === "private" ? sharedMemberIds : undefined,
      };
      let groupId = group?.id;
      if (group) {
        await apiClient.patch(`/api/health/medication-groups/${group.id}`, body);
      } else {
        const created = await apiClient.post<{ group: { id: string } }>(
          "/api/health/medication-groups",
          body,
        );
        groupId = created.group.id;
      }
      if (!groupId) throw new Error("Group save failed");

      const previouslyIn = new Set((group?.medications ?? []).map((m) => m.id));
      const toAdd = [...selectedMedIds].filter((id) => !previouslyIn.has(id));
      const toRemove = [...previouslyIn].filter((id) => !selectedMedIds.has(id));
      for (const medicationId of toAdd) {
        await apiClient.post(`/api/health/medication-groups/${groupId}/members`, { medicationId });
      }
      for (const medicationId of toRemove) {
        await apiClient.delete(`/api/health/medication-groups/${groupId}/members/${medicationId}`);
      }

      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? pharmacyErrorMessage(e, e.message) : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={group ? "Edit group" : "New medication group"}>
      <div className="space-y-4 px-6 py-4">
        {err ? <Alert variant="error">{err}</Alert> : null}
        <p className="text-sm text-[var(--color-text-muted)]">For {memberLabelText}</p>
        <label className="block space-y-1 text-sm">
          <span>Group name</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Morning meds" />
        </label>
        <MedScheduleEditor draft={scheduleDraft} onChange={setScheduleDraft} allowPrn={false} />
        <label className="block space-y-1 text-sm">
          <span>Remind (minutes before each dose, comma-separated — 0 = at dose time)</span>
          <Input value={offsetsText} onChange={(e) => setOffsetsText(e.target.value)} placeholder="0, 15" />
        </label>
        <Checkbox checked={enabled} onChange={(e) => setEnabled(e.target.checked)} label="Enabled" />
        <label className="block space-y-1 text-sm">
          <span>Visibility</span>
          <Select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as "household" | "private")}
          >
            <option value="private">Private</option>
            <option value="household">Household</option>
          </Select>
        </label>
        {visibility === "private" ? (
          <NoteSharePicker
            members={members}
            currentMemberId={memberId}
            value={sharedMemberIds}
            onChange={setSharedMemberIds}
            namePrefix="health-medgroup-share"
            hint="Private by default. Share with selected members so they can read this group."
          />
        ) : null}
        {matchingTimeMeds.length > 0 ? (
          <Alert variant="info">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {matchingTimeMeds.length} medication{matchingTimeMeds.length > 1 ? "s" : ""} for{" "}
                {memberLabelText} already scheduled at this time: {matchingTimeMeds.map((m) => m.name).join(", ")}.
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setSelectedMedIds((prev) => {
                    const next = new Set(prev);
                    for (const m of matchingTimeMeds) next.add(m.id);
                    return next;
                  });
                }}
              >
                Add all
              </Button>
            </div>
          </Alert>
        ) : null}
        <div className="space-y-2">
          <span className="text-sm font-medium text-[var(--color-text)]">Medications in this group</span>
          {eligibleMeds.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              No scheduled/interval medications available for {memberLabelText} yet — add one from the
              Individual medications list first.
            </p>
          ) : (
            <ul className="space-y-1">
              {eligibleMeds.map((med) => {
                const sharesTime =
                  scheduleDraft.scheduleKind === "scheduled" &&
                  med.scheduleKind === "scheduled" &&
                  (med.schedule.times ?? []).some((t) => draftTimes.has(t.slice(0, 5)));
                return (
                <li key={med.id}>
                  <Checkbox
                    checked={selectedMedIds.has(med.id)}
                    onChange={(e) => {
                      setSelectedMedIds((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(med.id);
                        else next.delete(med.id);
                        return next;
                      });
                    }}
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        {med.name}
                        {med.dosage ? ` · ${med.dosage}` : ""}
                        {sharesTime ? <Badge tone="accent">Same time</Badge> : null}
                      </span>
                    }
                  />
                </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={busy || !name.trim()}>
            Save
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

export function MedicationManagerClient({
  members,
  currentMemberId,
  initialMedicationId,
  initialFill,
  initialSupplyMedicationId,
}: {
  members: NoteShareMember[];
  currentMemberId: string;
  /** A calendar chip or notice for a fill appointment: show that person's organizer and open the appointment (WHO-431). */
  initialFill?: { memberId: string; planId: string; date: string };
  /** A calendar chip or notice for a refill: show that medication's supply and mark it (WHO-431). */
  initialSupplyMedicationId?: string;
  /** Deep-link (e.g. a push notification's `?medication=`) — opens that medication's edit sheet
   *  once it loads, switching to its owning member first if needed. */
  initialMedicationId?: string;
}) {
  const router = useRouter();
  const [selectedMemberId, setSelectedMemberId] = useState(() =>
    resolveDefaultMemberId(currentMemberId, members),
  );
  const [medications, setMedications] = useState<HealthMedication[]>([]);
  const [groups, setGroups] = useState<MedicationGroup[]>([]);
  const [capabilities, setCapabilities] = useState<Record<string, HealthAclGrants>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [medSheetOpen, setMedSheetOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<HealthMedication | null>(null);
  /** Open the medication editor from inside the organizer and supply screens (WHO-446). */
  const editMedicationById = useCallback(
    (id: string) => {
      const med = medications.find((m) => m.id === id);
      if (!med) return;
      setEditingMed(med);
      setMedSheetOpen(true);
    },
    [medications],
  );
  const [groupSheetOpen, setGroupSheetOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<MedicationGroup | null>(null);
  const [directoryFilter, setDirectoryFilter] = useState<MedicationDirectoryFilter>("all");
  const [directorySearch, setDirectorySearch] = useState("");
  const initialMedHandled = useRef(false);
  const fillLinkHandled = useRef(false);
  const supplyLinkHandled = useRef(false);
  const sections = useSectionOpen();
  const jumpTo = useCallback(
    (id: SectionId) => {
      sections.show(id);
      // After the section has opened and painted, bring it to the top.
      requestAnimationFrame(() => document.getElementById(`health-section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    },
    [sections],
  );
  const [appointmentLink, setAppointmentLink] = useState<{ planId: string; date: string } | null>(null);
  const [supplyHighlight, setSupplyHighlight] = useState<string | null>(null);
  /** Bumped after every reload of the medications, so the pharmacy card's counts follow them. */
  const [pharmacyRefresh, setPharmacyRefresh] = useState(0);
  /** A medication just resumed whose supply estimate now needs confirming; the Supplies card asks about it. */
  const [promptMedicationId, setPromptMedicationId] = useState<string | null>(null);

  // A link or notice that points inside a folded section opens it first, so the target is actually on screen (WHO-447).
  const showSection = sections.show;
  useEffect(() => {
    if (promptMedicationId || supplyHighlight) showSection("supplies", false);
  }, [promptMedicationId, supplyHighlight, showSection]);
  useEffect(() => {
    if (appointmentLink) showSection("organizer", false);
  }, [appointmentLink, showSection]);

  // `silent` reloads in place (no "Loading…" flash), for changes made from sheets that must stay open.
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [medsRes, groupsRes, capsRes] = await Promise.all([
        apiClient.get<{ medications: HealthMedication[] }>("/api/health/medications"),
        apiClient.get<{ groups: MedicationGroup[] }>("/api/health/medication-groups"),
        apiClient.get<{ bySubject: Record<string, HealthAclGrants> }>("/api/health/capabilities"),
      ]);
      setMedications(medsRes.medications);
      setGroups(groupsRes.groups);
      setCapabilities(capsRes.bySubject ?? {});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load medications");
    } finally {
      setLoading(false);
      setPharmacyRefresh((n) => n + 1);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!initialMedicationId || initialMedHandled.current || loading) return;
    const med = medications.find((m) => m.id === initialMedicationId);
    if (!med) return;
    initialMedHandled.current = true;
    setSelectedMemberId(med.memberId);
    setEditingMed(med);
    setMedSheetOpen(true);
  }, [initialMedicationId, medications, loading]);

  // A fill appointment's link: switch to that person, then the organizer card opens the appointment once its plan has loaded.
  useEffect(() => {
    if (!initialFill || fillLinkHandled.current || loading) return;
    fillLinkHandled.current = true;
    if (members.some((m) => m.memberId === initialFill.memberId)) setSelectedMemberId(initialFill.memberId);
    setAppointmentLink({ planId: initialFill.planId, date: initialFill.date });
    router.replace("/health");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFill, loading]);

  // A refill's link: switch to the medication's person and mark its supply. A medication that is gone or hidden says so.
  useEffect(() => {
    if (!initialSupplyMedicationId || supplyLinkHandled.current || loading) return;
    supplyLinkHandled.current = true;
    const med = medications.find((m) => m.id === initialSupplyMedicationId);
    if (med) {
      setSelectedMemberId(med.memberId);
      setSupplyHighlight(med.id);
    } else {
      setError("That medication is no longer available to you.");
    }
    router.replace("/health");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSupplyMedicationId, medications, loading]);

  const writableMemberIds = members
    .filter((m) => capabilities[m.memberId]?.medications === "write")
    .map((m) => m.memberId);
  const canWriteSelected = writableMemberIds.includes(selectedMemberId);

  const memberMeds = medications.filter((m) => m.memberId === selectedMemberId);
  const ungroupedMeds = memberMeds.filter((m) => !m.groupIds || m.groupIds.length === 0);
  const memberGroups = groups.filter((g) => g.memberId === selectedMemberId);
  const groupNameById = useMemo(
    () => new Map(memberGroups.map((g) => [g.id, g.name] as const)),
    [memberGroups],
  );
  const groupedMedCount = memberMeds.filter((m) => m.groupIds && m.groupIds.length > 0).length;
  const prnMedCount = memberMeds.filter((m) => isAsNeededMedScheduleKind(m.scheduleKind)).length;
  const pausedMedCount = memberMeds.filter((m) => !m.enabled).length;
  const directoryMeds = useMemo(
    () => filterMedicationDirectory(memberMeds, directoryFilter, directorySearch, groupNameById),
    [memberMeds, directoryFilter, directorySearch, groupNameById],
  );

  const timelineChips = useMemo<TimelineChip[]>(() => {
    const chips: TimelineChip[] = [];
    for (const g of memberGroups) {
      if (g.scheduleKind !== "scheduled") continue;
      const times = Array.isArray(g.schedule.times) ? (g.schedule.times as string[]) : [];
      for (const t of times) {
        chips.push({
          key: `group-${g.id}-${t}`,
          hhmm: t,
          minutesOfDay: timeToMinutes(t),
          label: g.name,
          detail: `${g.name} (${g.medications.length} meds)`,
          kind: "group",
        });
      }
    }
    for (const med of ungroupedMeds) {
      if (med.scheduleKind !== "scheduled" || !med.enabled) continue;
      const times = med.schedule.times ?? [];
      for (const t of times) {
        chips.push({
          key: `med-${med.id}-${t}`,
          hhmm: t,
          minutesOfDay: timeToMinutes(t),
          label: med.name,
          detail: med.name,
          kind: "medication",
        });
      }
    }
    return chips.sort((a, b) => a.minutesOfDay - b.minutesOfDay);
  }, [memberGroups, ungroupedMeds]);

  const intervalOrPrnMeds = ungroupedMeds.filter((m) => m.scheduleKind !== "scheduled" && m.enabled);
  const intervalGroups = memberGroups.filter((g) => g.scheduleKind === "interval");

  async function deleteGroup(group: MedicationGroup) {
    if (!confirm(`Delete "${group.name}"? Member medications go back to their own schedule.`)) return;
    try {
      await apiClient.delete(`/api/health/medication-groups/${group.id}`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete group");
    }
  }

  async function deleteMedication(med: HealthMedication) {
    const inGroupCount = med.groupIds?.length ?? 0;
    const groupNote =
      inGroupCount > 0
        ? ` It will also be removed from ${inGroupCount} group${inGroupCount > 1 ? "s" : ""}.`
        : "";
    if (
      !confirm(
        `Delete "${med.name}"?${groupNote} Its dose history is kept. To stop it for a while instead, use Pause.`,
      )
    ) {
      return;
    }
    try {
      await apiClient.delete(`/api/health/medications/${med.id}`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete medication");
    }
  }

  // Pausing keeps the med (and its group memberships) but stops reminders and doses; the API
  // records the pause period so adherence doesn't count those days as missed.
  async function toggleMedicationActive(med: HealthMedication) {
    try {
      const res = await apiClient.patch<{ medication?: HealthMedication }>(`/api/health/medications/${med.id}`, { enabled: !med.enabled });
      // Back from a pause with an estimate that predates it: ask whether it is still right (WHO-423).
      if (!med.enabled && res.medication?.supply?.needsConfirmation) setPromptMedicationId(med.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update medication");
    }
  }

  // Grouped rows inside the Groups card skip Delete (use the master Individual medications list
  // where every group badge is shown together); rows in the master directory show group badges and
  // always allow Edit, Pause/Resume, and Delete.
  function renderMedRow(
    med: HealthMedication,
    key: string,
    { allowDelete = true, showGroupBadges = false }: { allowDelete?: boolean; showGroupBadges?: boolean } = {},
  ) {
    const medGroupLabels = showGroupBadges
      ? (med.groupIds ?? [])
          .map((id) => groupNameById.get(id))
          .filter((label): label is string => Boolean(label))
      : [];
    return (
      <ListItem key={key} as="li">
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 font-medium text-[var(--color-text)]">
              <span className="truncate">{med.name}</span>
              {!med.enabled ? <Badge>Paused</Badge> : null}
              {medGroupLabels.map((groupLabel) => (
                <Badge key={groupLabel} tone="accent">
                  {groupLabel}
                </Badge>
              ))}
              {med.supply && med.enabled ? (
                (() => {
                  const chip = supplyChip(med.supply, med.enabled);
                  return chip ? <Badge tone={chip.tone}>{chip.label}</Badge> : null;
                })()
              ) : null}
            </p>
            <p className="truncate text-sm text-[var(--color-text-muted)]">
              {med.dosage ? `${med.dosage} · ` : ""}
              {med.scheduleKind === "scheduled"
                ? scheduleSummary("scheduled", med.schedule)
                : med.scheduleKind === "interval"
                  ? scheduleSummary("interval", med.schedule)
                  : "As needed"}
            </p>
          </div>
          {canWriteSelected ? (
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="secondary" onClick={() => void toggleMedicationActive(med)}>
                {med.enabled ? "Pause" : "Resume"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setEditingMed(med);
                  setMedSheetOpen(true);
                }}
              >
                Edit
              </Button>
              {allowDelete ? (
                <Button size="sm" variant="secondary" onClick={() => void deleteMedication(med)}>
                  Delete
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </ListItem>
    );
  }

  return (
    <div className="space-y-4">
      {error ? <Alert variant="error">{error}</Alert> : null}

      <div className="flex flex-wrap gap-2">
        {members.map((m) => (
          <Button
            key={m.memberId}
            size="sm"
            variant={selectedMemberId === m.memberId ? "primary" : "secondary"}
            onClick={() => setSelectedMemberId(m.memberId)}
          >
            {m.label}
          </Button>
        ))}
      </div>

      {!loading ? (
        <nav aria-label="Jump to a section" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--color-text-muted)]">
          <span>Jump to</span>
          {SECTION_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => jumpTo(id)}
              className="rounded text-[var(--color-accent)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
            >
              {SECTION_LABELS[id]}
            </button>
          ))}
        </nav>
      ) : null}

      {loading ? (
        <ContentSkeleton />
      ) : (
        <>
          <Card>
            <CardBody className="space-y-3">
              <SectionHeader title={`${memberLabel(members, selectedMemberId)}'s day`} />
              <DayTimeline chips={timelineChips} />
              {intervalOrPrnMeds.length > 0 || intervalGroups.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {intervalGroups.map((g) => (
                    <Badge key={g.id} tone="accent">
                      {g.name} · {scheduleSummary("interval", g.schedule)}
                    </Badge>
                  ))}
                  {intervalOrPrnMeds.map((m) => (
                    <Badge key={m.id}>
                      {m.name} · {scheduleKindLabel(m.scheduleKind)}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card id="health-section-groups" className="scroll-mt-24">
            <CardBody className={sections.open.groups ? "space-y-4" : undefined}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CollapsibleHeader
                  id="health-groups"
                  title="Groups"
                  collapsed={!sections.open.groups}
                  onToggle={() => sections.toggle("groups")}
                  summary={countLabel(memberGroups.length, "group", "groups")}
                />
                {canWriteSelected && sections.open.groups ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingGroup(null);
                      setGroupSheetOpen(true);
                    }}
                  >
                    + New group
                  </Button>
                ) : null}
              </div>
              <div id="health-groups-body" hidden={!sections.open.groups} className="space-y-4">
                {memberGroups.length === 0 ? (
                  <EmptyState
                    title="No groups yet"
                    description="Bundle medications that share a time so reminders arrive together instead of one at a time."
                  />
                ) : (
                  <ul className="space-y-3">
                    {memberGroups.map((group) => (
                      <li
                        key={group.id}
                        className="space-y-2 rounded-lg border border-[var(--color-border)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-medium text-[var(--color-text)]">
                              {group.name}
                              {!group.enabled ? (
                                <span className="ml-2">
                                  <Badge>Disabled</Badge>
                                </span>
                              ) : null}
                            </p>
                            <p className="text-sm text-[var(--color-text-muted)]">
                              {scheduleSummary(group.scheduleKind, group.schedule)}
                            </p>
                          </div>
                          {canWriteSelected ? (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setEditingGroup(group);
                                  setGroupSheetOpen(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button size="sm" variant="secondary" onClick={() => void deleteGroup(group)}>
                                Delete
                              </Button>
                            </div>
                          ) : null}
                        </div>
                        {group.medications.length === 0 ? (
                          <p className="text-sm text-[var(--color-text-muted)]">No medications yet</p>
                        ) : (
                          // The group payload only carries a slim med shape; edit from the full
                          // medication row so the sheet gets schedule, groupIds, and canEdit.
                          <ul className="space-y-2">
                            {group.medications.map((m) => {
                              const med = medications.find((full) => full.id === m.id);
                              return med
                                ? renderMedRow(med, `${group.id}-${med.id}`, { allowDelete: false })
                                : null;
                            })}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardBody>
          </Card>

          <Card id="health-section-medications" className="scroll-mt-24">
            <CardBody className={sections.open.medications ? "space-y-4" : undefined}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CollapsibleHeader
                  id="health-medications"
                  title="Individual medications"
                  collapsed={!sections.open.medications}
                  onToggle={() => sections.toggle("medications")}
                  summary={countLabel(memberMeds.length, "medication", "medications")}
                />
                {canWriteSelected && sections.open.medications ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingMed(null);
                      setMedSheetOpen(true);
                    }}
                  >
                    + Add medication
                  </Button>
                ) : null}
              </div>
              <div id="health-medications-body" hidden={!sections.open.medications} className="space-y-4">
                {memberMeds.length === 0 ? (
                  <p className="text-sm text-[var(--color-text-muted)]">
                    No medications for {memberLabel(members, selectedMemberId)} yet.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter medications">
                        {(
                          [
                            { id: "all", label: `All (${memberMeds.length})` },
                            { id: "grouped", label: `Grouped (${groupedMedCount})` },
                            { id: "standalone", label: `Standalone (${ungroupedMeds.length})` },
                            ...(prnMedCount > 0 || directoryFilter === "prn"
                              ? [{ id: "prn" as const, label: `As needed (${prnMedCount})` }]
                              : []),
                            ...(pausedMedCount > 0 || directoryFilter === "paused"
                              ? [{ id: "paused" as const, label: `Paused (${pausedMedCount})` }]
                              : []),
                          ] as const
                        ).map((pill) => (
                          <Button
                            key={pill.id}
                            size="sm"
                            variant={directoryFilter === pill.id ? "primary" : "secondary"}
                            onClick={() => setDirectoryFilter(pill.id)}
                          >
                            {pill.label}
                          </Button>
                        ))}
                      </div>
                      <div className="w-full sm:w-64">
                        <Input
                          value={directorySearch}
                          onChange={(e) => setDirectorySearch(e.target.value)}
                          placeholder="Search medications or groups…"
                          aria-label="Search medications"
                        />
                      </div>
                    </div>
                    {directoryMeds.length === 0 ? (
                      <p className="text-sm text-[var(--color-text-muted)]">
                        No medications match the current filter.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {directoryMeds.map((med) =>
                          renderMedRow(med, med.id, { allowDelete: true, showGroupBadges: true }),
                        )}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </CardBody>
          </Card>

          <div id="health-section-organizer" className="scroll-mt-24 empty:hidden">
          <OrganizerSection
            key={selectedMemberId}
            memberId={selectedMemberId}
            memberLabelText={memberLabel(members, selectedMemberId)}
            members={members}
            medications={memberMeds}
            groups={memberGroups}
            canWrite={canWriteSelected}
            refreshKey={pharmacyRefresh}
            onMedicationsChanged={() => load(true)}
            onEditMedication={editMedicationById}
            collapsed={!sections.open.organizer}
            onToggleCollapsed={() => sections.toggle("organizer")}
            openAppointment={appointmentLink}
            onAppointmentOpened={() => setAppointmentLink(null)}
          />
          </div>

          <div id="health-section-supplies" className="scroll-mt-24 empty:hidden">
          <SuppliesSection
            memberId={selectedMemberId}
            memberLabelText={memberLabel(members, selectedMemberId)}
            medications={memberMeds}
            canWrite={canWriteSelected}
            onChanged={() => void load(true)}
            autoPromptMedicationId={promptMedicationId}
            onPromptHandled={() => setPromptMedicationId(null)}
            onEditMedication={editMedicationById}
            highlightMedicationId={supplyHighlight}
            onHighlightHandled={() => setSupplyHighlight(null)}
            collapsed={!sections.open.supplies}
            onToggleCollapsed={() => sections.toggle("supplies")}
          />
          </div>
        </>
      )}

      <div id="health-section-pharmacies" className="scroll-mt-24">
        <PharmaciesSection
          refreshKey={pharmacyRefresh}
          onChanged={() => void load(true)}
          collapsed={!sections.open.pharmacies}
          onToggleCollapsed={() => sections.toggle("pharmacies")}
        />
      </div>

      <HealthMedicationSheet
        open={medSheetOpen}
        medication={editingMed}
        members={members}
        currentMemberId={selectedMemberId}
        writableMemberIds={writableMemberIds}
        groups={groups}
        readOnly={Boolean(editingMed && editingMed.canEdit === false)}
        onClose={() => {
          setMedSheetOpen(false);
          setEditingMed(null);
          router.replace("/health");
        }}
        onSaved={() => {
          // Editing an existing medication can happen from inside the organizer or supply screens: reload quietly so
          // those cards (and the sheets open on them) are not torn down by the page's loading state (WHO-446).
          const wasEditing = editingMed !== null;
          setMedSheetOpen(false);
          setEditingMed(null);
          void load(wasEditing);
        }}
      />

      <MedGroupSheet
        open={groupSheetOpen}
        group={editingGroup}
        memberId={selectedMemberId}
        memberLabelText={memberLabel(members, selectedMemberId)}
        members={members}
        candidateMedications={memberMeds.filter((m) => !isAsNeededMedScheduleKind(m.scheduleKind))}
        onClose={() => {
          setGroupSheetOpen(false);
          setEditingGroup(null);
        }}
        onSaved={() => {
          setGroupSheetOpen(false);
          setEditingGroup(null);
          void load();
        }}
      />
    </div>
  );
}
