import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState, type PropsWithChildren } from "react";
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { ActionButton } from "@/components/ActionButton";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { DayNavigator } from "@/components/DayNavigator";
import { WorkoutDateField } from "@/components/WorkoutDateField";
import { WorkoutMonthGrid } from "@/components/WorkoutMonthGrid";
import { WorkoutLibraryItemLink, WorkoutLibraryLoadStatus } from "@/components/WorkoutLibraryControls";
import { isCompactLayout, spacing } from "@/theme";
import { calendarDateLabel, monthStart, shiftCalendarDay } from "@/utils/calendarDate";
import { useLocalDay } from "@/hooks/useLocalDay";
import { assignmentForDisplay } from "@/workouts/workoutAssignmentLookup";
import { countLabel } from "@/workouts/workoutLabels";
import { scopeWorkoutLibrary } from "@/workouts/workoutLibraryBrowse";
import { calendarGroups, scheduleStatus, type CalendarView } from "@/workouts/workoutCalendar";
import { assignmentTarget, type ClientWorkoutAssignment, type WorkoutLibraryData } from "@/workouts/workoutLibraryModel";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { getWorkoutCardLabels, loadWorkoutSession } from "@/workouts/workoutSession";

export function WorkoutCalendar({ coach = false, clientId, onBack }: { coach?: boolean; clientId?: string; onBack: () => void }) {
  const library = useWorkoutLibraryState();
  const { clients, loadStatus } = useCoachClientsState();
  const scope = coach ? clientId : library.data.previewClientId;
  const client = clients.find((c) => c.id === scope);
  if (library.status === "ready" && loadStatus === "ready" && (scope === undefined || client)) {
    return <Agenda key={scope ?? "all"} coach={coach} onBack={onBack} scope={scope} data={library.data} names={new Map(clients.map((c) => [c.id, c.name]))} />;
  }
  return <CalendarPage coach={coach} onBack={onBack}>
    {library.status !== "ready" ? <WorkoutLibraryLoadStatus state={library} retry={() => { void workoutLibrary.load(); }} /> :
      loadStatus !== "ready" ? <View style={styles.field}>
        <Text style={styles.muted}>{loadStatus === "loading" ? "Loading clients…" : "Clients could not be loaded."}</Text>
        {loadStatus === "error" && <ActionButton label="Retry clients" onPress={reloadCoachClients} />}
      </View> : <Text style={styles.error}>This client is unavailable.</Text>}
  </CalendarPage>;
}

function CalendarPage({ coach, onBack, backLabel = "Back from workout calendar", children }: PropsWithChildren<{
  coach: boolean; onBack: () => void; backLabel?: string;
}>) {
  const insets = useSafeAreaInsets();
  return <ThemedBackground><TabScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}>
    <SectionMasthead coach={coach} onBack={onBack} backLabel={backLabel} />
    <PageTitle>Workout calendar</PageTitle>
    {children}
  </TabScrollView></ThemedBackground>;
}

function Agenda({ coach, scope, data, names, onBack }: { coach: boolean; scope?: string; data: WorkoutLibraryData; names: ReadonlyMap<string, string>; onBack: () => void }) {
  const router = useRouter();
  const copies = useMemo(() => scopeWorkoutLibrary(data, scope).assignments, [data, scope]);
  const today = useLocalDay();
  const [view, setView] = useState<CalendarView>({ kind: "month" });
  const [editing, setEditing] = useState<ClientWorkoutAssignment | null>(null);
  const [feedback, setFeedback] = useState("");
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const [progress, setProgress] = useState<Map<string, string> | null>(new Map());

  const showList = view.kind !== "month";
  useFocusEffect(useCallback(() => {
    if (!showList) return;
    let active = true;
    Promise.all(copies.map(async ({ workout }) => {
      const saved = await loadWorkoutSession(workout.id);
      return [workout.id, saved && saved.timer.status !== "ready" ? getWorkoutCardLabels(workout, saved).status : ""] as const;
    })).then((rows) => { if (active) setProgress(new Map(rows)); }, () => { if (active) setProgress(null); });
    return () => { active = false; };
  }, [copies, showList]));

  const groups = view.kind === "month" ? [] : calendarGroups(copies, view, today);
  const day = view.kind === "day" ? view.day : today;
  const month = view.kind === "month" && view.month ? view.month : monthStart(day);
  const browse = (next: CalendarView) => { setFeedback(""); setView(next); };
  const chooseDay = (value: string) => browse({ kind: "day", day: value });
  const showMonth = useCallback(() => { setFeedback(""); setView({ kind: "month", month: monthStart(day) }); }, [day]);
  useFocusEffect(useCallback(() => {
    if (view.kind !== "day") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { showMonth(); return true; });
    return () => sub.remove();
  }, [view.kind, showMonth]));
  const empty = !copies.length ? "No workouts assigned yet." : view.kind === "day" ? "No workouts scheduled for this day."
    : view.kind === "unscheduled" ? "No unscheduled workouts." : copies.some((c) => c.workout.scheduledDate) ? "No upcoming workouts." : "No scheduled workouts yet.";

  return <CalendarPage key={view.kind} coach={coach} onBack={view.kind === "day" ? showMonth : onBack}
    backLabel={view.kind === "day" ? "Back to month view" : "Back from workout calendar"}>
    {view.kind === "day" && <DayNavigator label={calendarDateLabel(day)}
      onPrevious={day > "0000-01-01" ? () => chooseDay(shiftCalendarDay(day, -1)) : undefined}
      onNext={day < "9999-12-31" ? () => chooseDay(shiftCalendarDay(day, 1)) : undefined} />}
    <Text style={styles.muted}>{scope === undefined ? "All demo clients" : names.get(scope)} · Saved on this device</Text>
    {view.kind === "month" && <WorkoutMonthGrid month={month} today={today} assignments={copies} onDay={chooseDay}
      onMonth={(value) => browse({ kind: "month", month: value })} />}
    {view.kind !== "day" && <View style={[styles.actions, compact && styles.stacked]}>
      {view.kind !== "month" && <ActionButton inline={!compact} label="Month" secondary onPress={showMonth} />}
      <ActionButton label="Upcoming" selected={view.kind === "upcoming"} onPress={() => browse({ kind: "upcoming" })} />
      <ActionButton label="Unscheduled" selected={view.kind === "unscheduled"} onPress={() => browse({ kind: "unscheduled" })} />
    </View>}
    {!!feedback && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}
    {showList && progress === null && <Text accessibilityRole="alert" style={styles.error}>Workout progress could not be loaded. Schedule dates are still available.</Text>}
    {!groups.length && (showList || !copies.length) && <View style={styles.card}><Text style={styles.heading}>{empty}</Text>
      <Text style={styles.muted}>{!copies.length ? "Assigned workouts will appear here." : view.kind === "day" ? "Use the arrows to browse days or Back to see the month." : view.kind === "unscheduled" ? "Check Upcoming or choose a day to see dated workouts." : "Browse another date or check Unscheduled for workouts without a date."}</Text>
      {coach && !copies.length && <ActionButton label="Open workout library" secondary onPress={() => router.navigate({ pathname: "/coach/workouts", params: scope ? { clientId: scope } : {} })} />}
    </View>}
    {groups.map(([date, items]) => <View key={date} style={styles.field}>
      {view.kind !== "day" && <Text accessibilityRole="header" style={styles.heading}>{date ? calendarDateLabel(date) : "Without a date"}</Text>}
      {items.map((copy) => {
        const workout = assignmentForDisplay(copy, data.templates);
        const who = names.get(copy.clientId) ?? "Unavailable client";
        const dateLabel = date ? calendarDateLabel(date) : "No date set";
        const status = progress?.get(copy.id) || scheduleStatus(copy.workout.scheduledDate, today);
        return <View key={copy.id} style={styles.card}>
          <WorkoutLibraryItemLink kind="workout" title={workout.title} summary={countLabel(workout.exercises.length, "exercise")}
            metadata={[coach && who, dateLabel, status].filter(Boolean).join(" · ")}
            disabled={false} onPress={() => coach ? router.push({ pathname: "/coach/workouts/details/[kind]/[itemId]", params: {
              kind: "workout", itemId: copy.id, from: "calendar", ...(scope && { clientId: scope }),
            } }) : router.push({ pathname: "/client/home/workout/[workoutId]", params: { workoutId: copy.id } })} />
          {coach && names.has(copy.clientId) && <ActionButton label={date ? "Change date" : "Set date"} secondary
            accessibilityLabel={`Schedule ${workout.title} for ${who}, ${dateLabel}`} onPress={() => { setFeedback(""); setEditing(copy); }} />}
        </View>;
      })}
    </View>)}
    {editing && <AssignmentDateEditor copy={editing} title={assignmentForDisplay(editing, data.templates).title} clientName={names.get(editing.clientId) ?? "Unavailable client"}
      onCancel={() => setEditing(null)} onSaved={(date) => {
        setEditing(null); setView(date ? { kind: "day", day: date } : { kind: "unscheduled" });
        setFeedback(date ? `Workout scheduled for ${calendarDateLabel(date)}.` : "Date cleared. The workout is still assigned.");
      }} />}
  </CalendarPage>;
}

function AssignmentDateEditor({ copy, title, clientName, onCancel, onSaved }: {
  copy: ClientWorkoutAssignment; title: string; clientName: string; onCancel: () => void; onSaved: (day?: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState(copy.workout.scheduledDate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  async function save() {
    if (pending.current) return;
    pending.current = true; setSaving(true); setError("");
    try { await workoutLibrary.setAssignmentDate(assignmentTarget(copy), date); onSaved(date); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The date could not be saved. Try again."); }
    finally { pending.current = false; setSaving(false); }
  }
  return <Modal transparent visible animationType="fade" onRequestClose={() => { if (!pending.current) onCancel(); }}>
    <View style={[styles.overlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
      <View accessibilityViewIsModal style={styles.modal}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.field}>
          <Text accessibilityRole="header" style={styles.heading}>Schedule workout</Text>
          <Text style={styles.label}>{title} · {clientName}</Text>
          <Text style={styles.muted}>Assigned {new Date(copy.assignedAt).toLocaleString()}</Text>
          <WorkoutDateField value={date} onChange={setDate} disabled={saving} />
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </ScrollView>
        <ActionButton label={saving ? "Saving…" : "Save date"} onPress={() => { void save(); }} disabled={saving || date === copy.workout.scheduledDate} />
        <ActionButton label="Cancel" secondary disabled={saving} onPress={onCancel} />
      </View>
    </View>
  </Modal>;
}
