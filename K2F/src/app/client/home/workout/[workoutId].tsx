import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";
import { ActionButton } from "@/components/ActionButton";
import { ThemedBackground } from "@/components/ThemedBackground";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { BrandedPage } from "@/components/BrandedPage";
import { AlternativeExerciseModal } from "@/components/AlternativeExerciseModal";
import { ExerciseDetailsModal } from "@/components/ExerciseDetailsModal";
import { ExerciseSetsModal } from "@/components/ExerciseSetsModal";
import { RecordedSets } from "@/components/RecordedSets";
import { CoachNoteButton, CoachNoteSheet } from "@/components/CoachNoteSheet";
import { WorkoutCoachNoteCard } from "@/components/WorkoutCoachNoteCard";
import { WorkoutProgressIndicator } from "@/components/WorkoutProgressIndicator";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getWorkoutCardLabels } from "@/workouts/workoutSessionModel";
import { elapsedWorkoutTime, formatWorkoutTime } from "@/workouts/workoutTimer";
import { useWorkoutSession } from "@/hooks/useWorkoutSession";
import type { WorkoutTimerAction } from "@/workouts/workoutSessionService";

import { getWorkoutCoachNote } from "@/workouts/coachNote";
import { assignmentForDisplay } from "@/workouts/workoutAssignmentLookup";
import { getWorkoutById, workoutBelongsToClient } from "@/workouts/workoutSource";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { getWorkoutProgress } from "@/workouts/workoutProgress";
import { countLabel, prescriptionLabel } from "@/workouts/workoutLabels";
import type { AssignedWorkout } from "@/workouts/workout";
import { getAlternativeName, isUsingAlternative, performedExerciseName } from "@/workouts/exerciseAlternative";

export default function WorkoutDetails() {
    const { workoutId, resume } = useLocalSearchParams<{ workoutId: string; resume?: string }>();
    const router = useRouter();
    const library = useWorkoutLibraryState();
    const savedWorkout = workoutBelongsToClient(workoutId, library.data.previewClientId) ? getWorkoutById(workoutId) : undefined;
    const assignment = library.data.assignments.find((item) => item.id === savedWorkout?.id);
    const workout = useMemo(() => assignment ? assignmentForDisplay(assignment, library.data.templates) : savedWorkout,
      [assignment, library.data.templates, savedWorkout]);

    if (library.status !== "ready") return <BrandedPage underNativeHeader title={library.status === "loading" ? "Loading workout…" : "Workout unavailable"}>
      {library.status === "error" && <><Text accessibilityRole="alert" style={styles.subtitle}>{library.error}</Text>
        <Pressable accessibilityRole="button" onPress={() => { void workoutLibrary.load(); }} style={styles.sessionButton}>
        <Text style={styles.sessionButtonText}>Retry workout library</Text>
      </Pressable></>}
    </BrandedPage>;

    if (!workout) {
      return (
        <BrandedPage underNativeHeader title="Workout unavailable">
          <Text style={styles.subtitle}>This workout could not be found.</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.finishButton}
            onPress={() => router.replace("/client/home")}
          >
            <Text style={styles.finishButtonText}>Back to dashboard</Text>
          </Pressable>
        </BrandedPage>
      );
    }

    return <WorkoutContent key={workout.id} workout={workout} resumeRequest={resume} />;
}

type WorkoutOverlay = { kind: "details" | "sets" | "alternatives"; exerciseId: string } | { kind: "note" | "finish" | "end" };

function WorkoutContent({ workout, resumeRequest }: { workout: AssignedWorkout; resumeRequest?: string }) {
    const { width, fontScale } = useWindowDimensions();
    const compact = isCompactLayout(width, fontScale);
    const insets = useSafeAreaInsets();
    const session = useWorkoutSession(workout, resumeRequest);
    const { exercises, timer, outcome, now, isLoadingSession, isSavingSession, sessionLoadFailed,
      sessionError, progressSaveError, sessionDisabled, toggleExercise } = session;
    const [overlay, setOverlay] = useState<WorkoutOverlay | null>(null);
    const [noteScrolledAway, setNoteScrolledAway] = useState(false);
    const noteCardBottom = useRef<number | null>(null);
    const selectedExercise = overlay && "exerciseId" in overlay
      ? exercises.find((exercise) => exercise.id === overlay.exerciseId) ?? null : null;
    const confirmation = overlay?.kind === "finish" || overlay?.kind === "end" ? overlay.kind : null;
    const isPaused = timer.status === "paused";
    async function changeSession(action: WorkoutTimerAction) {
      if (await session.changeSession(action)) setOverlay(null);
    }

    const summary = getWorkoutProgress(exercises);
    const coachNote = getWorkoutCoachNote(workout);
    const sessionLabel = [workout.title, workout.scheduleLabel].filter(Boolean).join(" · ");
    const noteStatusText = [
      { ready: "Workout not started", running: "Workout running", paused: "Workout paused", ended: "Workout ended" }[timer.status],
      timer.status === "ready" ? undefined : formatWorkoutTime(elapsedWorkoutTime(timer, now)),
      `${summary.completed} of ${countLabel(summary.total, "exercise")} complete`,
    ].filter(Boolean).join(" · ");
    const workoutStatus = getWorkoutCardLabels(workout, { workoutId: workout.id, exercises, timer, outcome }).status;

if (isLoadingSession) {
  return (
    <BrandedPage underNativeHeader title="Loading workout…">
        <ActivityIndicator size="large" color={colors.primary} />
    </BrandedPage>
  );
}

if (sessionLoadFailed) {
  return (
    <BrandedPage underNativeHeader title="Workout unavailable">
        <Text accessibilityRole="alert" style={styles.subtitle}>{session.loadError}</Text>
        <Pressable accessibilityRole="button" onPress={session.retryLoad}
          style={({ pressed }) => [styles.sessionButton, pressed && styles.buttonPressed]}>
          <Text style={styles.sessionButtonText}>Try again</Text>
        </Pressable>
    </BrandedPage>
  );
}

return (
    <ThemedBackground>
      <View style={styles.pinnedProgress}><K2FBrand /><WorkoutProgressIndicator progress={summary} /></View>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, coachNote && styles.contentWithNoteButton]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={32}
        onScroll={(event) => {
          const bottom = noteCardBottom.current;
          if (bottom === null) return;
          const scrolledAway = event.nativeEvent.contentOffset.y > bottom;
          if (scrolledAway !== noteScrolledAway) setNoteScrolledAway(scrolledAway);
        }}
      >
        <PageTitle>{workout.title}</PageTitle>
        <View style={[styles.subtitleRow, compact && styles.subtitleRowCompact]}>
          <Text style={[styles.subtitle, styles.subtitleText]}>
            {[workoutStatus, workout.scheduleLabel].filter(Boolean).join(" · ")}
          </Text>
        </View>

        {coachNote && (
          <View onLayout={(event) => {
            const { y, height } = event.nativeEvent.layout;
            noteCardBottom.current = y + height;
          }}>
            <WorkoutCoachNoteCard note={coachNote} sessionLabel={sessionLabel} collapsible />
          </View>
        )}

        <View style={styles.sessionCard}>
          <View style={[styles.timerRow, compact && styles.timerRowCompact]}>
            <View style={[styles.timerSummary, compact && styles.timerSummaryCompact]}>
              <Text style={styles.timerLabel}>{timer.status === "ended" ? "Workout duration" : "Active workout time"}</Text>
              <Text accessibilityLabel={`Workout time ${formatWorkoutTime(elapsedWorkoutTime(timer, now))}`} style={styles.timerValue}>
                {formatWorkoutTime(elapsedWorkoutTime(timer, now))}
              </Text>
            </View>
            <View style={[styles.sessionActions, compact && styles.sessionActionsCompact,
              fontScale >= layout.largeFontScale && styles.sessionActionsLargeText]}>
              {timer.status === "ended" ? (
                <Pressable accessibilityRole="button" disabled={isSavingSession} onPress={() => changeSession("start")}
                  style={({ pressed }) => [styles.sessionButton, styles.sessionAction, pressed && styles.buttonPressed]}>
                  <Text style={styles.sessionButtonText}>Start New Workout</Text>
                </Pressable>
              ) : <>
                <ActionButton disabled={isSavingSession} secondary={timer.status === "running" || summary.isComplete}
                  label={isSavingSession ? "Saving..." : timer.status === "ready" ? "Start Workout" : isPaused ? "Resume" : "Ⅱ Pause Workout"}
                  onPress={() => changeSession(timer.status === "ready" ? "start" : isPaused ? "resume" : "pause")}
                  style={styles.sessionAction} />
                {summary.isComplete && timer.status !== "ready" ? <Pressable accessibilityRole="button" disabled={isSavingSession}
                  onPress={() => setOverlay({ kind: "finish" })}
                  style={({ pressed }) => [styles.sessionButton, styles.sessionAction, pressed && styles.buttonPressed]}>
                  <Text style={styles.sessionButtonText}>Finish Workout</Text>
                </Pressable> : isPaused && <Pressable accessibilityRole="button" disabled={isSavingSession}
                  onPress={() => setOverlay({ kind: "end" })}
                  style={({ pressed }) => [styles.sessionButton, styles.sessionAction, styles.endButton, pressed && styles.buttonPressed]}>
                  <Text style={styles.sessionButtonText}>End Workout</Text>
                </Pressable>}
              </>}
            </View>
          </View>
          {sessionError ? <Text accessibilityRole="alert" style={styles.sessionMessage}>{sessionError}</Text> : null}
          {progressSaveError ? <View>
            <Text accessibilityRole="alert" style={styles.sessionMessage}>{progressSaveError}</Text>
            <Pressable accessibilityRole="button" onPress={session.retrySave}
              style={({ pressed }) => [styles.leaveButton, pressed && styles.buttonPressed]}>
              <Text style={styles.leaveButtonText}>Retry saving progress</Text>
            </Pressable>
          </View> : null}
          {isPaused && <Text style={styles.sessionMessage}>Workout paused. Your progress is saved.</Text>}
          {timer.status === "ended" && (
            <Text accessibilityLiveRegion="polite" style={styles.sessionMessage}>
              {outcome === "completed" ? "Workout completed successfully! Saved to your workout history."
                : outcome === "ended-early" ? `Workout ended early. ${summary.completed} of ${countLabel(summary.total, "exercise")} completed. Saved to history; not counted as a completed workout.`
                : `Workout ended. ${summary.completed} of ${countLabel(summary.total, "exercise")} completed.`}
            </Text>
          )}
        </View>

        {exercises.map((exercise) => {
          const name = performedExerciseName(exercise);
          const alternative = getAlternativeName(exercise);
          return (
          <View key={exercise.id} style={[styles.exerciseCard, exercise.completed && styles.completedCard]}>
            <View style={styles.rowBetween}>
              <View style={styles.exerciseText}>
                <Text accessibilityRole="header" style={styles.exerciseName}>{name}</Text>
                {isUsingAlternative(exercise) ? <Text style={styles.prescription}>Alternative in place of {exercise.name}</Text>
                  : alternative && <Text style={styles.prescription}>Alternative available: {alternative}</Text>}
                <Text style={styles.prescription}>
                  Target: {prescriptionLabel(exercise)}
                </Text>
                {exercise.restSeconds !== undefined && <Text style={styles.exerciseStatus}>Rest: {countLabel(exercise.restSeconds, "second")}</Text>}
                {timer.status !== "ready" && <Text accessibilityLiveRegion="polite" style={exercise.completed ? styles.exerciseStatusComplete : styles.exerciseStatus}>
                  {exercise.actualSets?.filter((set) => set.completed ?? exercise.completed).length ?? 0} of {countLabel(exercise.actualSets?.length ?? 0, "set")} confirmed
                </Text>}
              </View>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`${name} completed`}
                disabled={sessionDisabled || exercise.actualSets?.length === 0}
                accessibilityState={{ checked: exercise.completed, disabled: sessionDisabled || exercise.actualSets?.length === 0 }}
                onPress={() => toggleExercise(exercise.id)}
                accessibilityHint="Checks or unchecks every set. Checking accepts suggested values for any empty fields on unconfirmed sets."
                style={({ pressed }) => [
                  styles.checkbox,
                  exercise.completed && styles.checkboxCompleted,
                  pressed && styles.buttonPressed,
                ]}
              >
                {exercise.completed && <Text style={styles.checkmark}>✓</Text>}
              </Pressable>
            </View>
            {timer.status !== "ready" && <RecordedSets exercise={exercise} preview={timer.status !== "ended"} />}

            <View style={[styles.buttonRow, compact && styles.buttonRowCompact]}>
              <ActionButton label={timer.status === "running" ? "Log sets" : "View sets"} accessibilityLabel={`View ${name} sets`}
                secondary={timer.status !== "running"} style={!compact && styles.sessionAction}
                onPress={() => setOverlay({ kind: "sets", exerciseId: exercise.id })} />
              <ActionButton label="Exercise details" accessibilityLabel={`View ${name} details`} secondary
                style={!compact && styles.sessionAction} onPress={() => setOverlay({ kind: "details", exerciseId: exercise.id })} />
              {alternative && <ActionButton label="Alternatives" accessibilityLabel={`View alternative exercises for ${exercise.name}`} secondary
                style={!compact && styles.sessionAction} onPress={() => setOverlay({ kind: "alternatives", exerciseId: exercise.id })} />}
            </View>
          </View>
          );
        })}
      </ScrollView>
      </KeyboardAvoidingView>
      {coachNote && noteScrolledAway && !overlay && (
        <CoachNoteButton onPress={() => setOverlay({ kind: "note" })} />
      )}
      {coachNote && (
        <CoachNoteSheet
          note={coachNote}
          sessionLabel={sessionLabel}
          visible={overlay?.kind === "note"}
          statusText={noteStatusText}
          onClose={() => setOverlay(null)}
        />
      )}
      <ExerciseDetailsModal
        exercise={overlay?.kind === "details" ? selectedExercise : null}
        onClose={() => setOverlay(null)}
      />
      <AlternativeExerciseModal
        exercise={overlay?.kind === "alternatives" ? selectedExercise : null}
        disabled={sessionDisabled}
        onChoose={(useAlternative) => { if (selectedExercise) session.chooseAlternative(selectedExercise.id, useAlternative); }}
        onClose={() => setOverlay(null)}
      />
      <ExerciseSetsModal
        exercise={overlay?.kind === "sets" ? selectedExercise : null}
        status={timer.status}
        progress={summary}
        disabled={sessionDisabled}
        onClose={() => setOverlay(null)}
        onChange={(setId, field, value) => {
          if (selectedExercise) session.updateSet(selectedExercise.id, setId, field, value);
        }}
        onToggle={(setId) => {
          if (selectedExercise) session.toggleSet(selectedExercise.id, setId);
        }}
        onAdd={() => { if (selectedExercise) session.addSet(selectedExercise.id); }}
        onRemove={() => { if (selectedExercise) session.removeSet(selectedExercise.id); }}
      />
      <Modal transparent visible={confirmation !== null} animationType="fade"
        onRequestClose={() => { if (!isSavingSession) setOverlay(null); }}>
        <View style={[styles.confirmOverlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
          <View accessibilityViewIsModal style={styles.confirmCard}>
            <ScrollView contentContainerStyle={styles.confirmContent}>
              <Text accessibilityRole="header" style={styles.exerciseName}>{confirmation === "finish" ? "Confirm workout completion?" : "End this workout early?"}</Text>
              <Text style={styles.progressSummary}>
                {confirmation === "finish"
                  ? `${summary.total === 1 ? "Your exercise is complete" : `All ${summary.total} exercises are complete`}. Confirm to save your performed sets and active time to workout history.`
                  : `You have ${summary.remaining} incomplete ${summary.remaining === 1 ? "exercise" : "exercises"}. Your progress will be recorded as ended early, not completed.`}
              </Text>
              <Text accessibilityRole="header" style={styles.reviewHeading}>Review your log</Text>
              {confirmation && exercises.map((exercise) => <View key={exercise.id} style={styles.reviewExercise}>
                <Text accessibilityRole="header" style={styles.reviewHeading}>{performedExerciseName(exercise)}</Text>
                <RecordedSets exercise={exercise} />
              </View>)}
            </ScrollView>
            <View style={styles.confirmActions}>
              <Pressable accessibilityRole="button" disabled={isSavingSession}
                onPress={() => { if (confirmation) void changeSession(confirmation); }}
                style={({ pressed }) => [styles.sessionButton, confirmation === "end" && styles.endButton, pressed && styles.buttonPressed]}>
                <Text style={styles.sessionButtonText}>{isSavingSession ? "Saving..." : confirmation === "finish" ? "Confirm completion" : "End Anyway"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={isSavingSession}
                onPress={() => setOverlay(null)}
                style={({ pressed }) => [styles.leaveButton, pressed && styles.buttonPressed]}>
                <Text style={styles.leaveButtonText}>Keep Workout</Text>
              </Pressable>
              {sessionError ? <Text accessibilityRole="alert" style={styles.progressSummary}>{sessionError}</Text> : null}
            </View>
          </View>
        </View>
      </Modal>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  pinnedProgress: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xs },
  screen: { flex: 1 },
  timerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  timerRowCompact: { flexDirection: "column", alignItems: "stretch", gap: spacing.sm },
  timerSummary: { flex: 1, gap: spacing.xs },
  timerSummaryCompact: { flex: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  timerLabel: { color: colors.textMuted, fontSize: typography.caption, flexShrink: 1 },
  timerValue: { ...textStyles.metric, flexShrink: 1 },
  sessionActions: { flexDirection: "row", flex: 2, gap: spacing.sm },
  sessionActionsCompact: { flex: 0 },
  sessionActionsLargeText: { flexDirection: "column", flex: 0 },
  sessionAction: { flex: 1, minWidth: layout.minTouchTarget },
  endButton: { backgroundColor: colors.danger },
  confirmOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center", padding: spacing.lg },
  confirmCard: { backgroundColor: colors.surface, borderRadius: radii.card, width: "100%", maxWidth: layout.maxContentWidth, maxHeight: "100%", overflow: "hidden" },
  confirmContent: { padding: spacing.md, gap: spacing.md },
  confirmActions: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  reviewHeading: { color: colors.text, fontSize: typography.body, fontWeight: "700" },
  reviewExercise: { backgroundColor: colors.surfaceMuted, borderRadius: radii.control, padding: spacing.md, gap: spacing.sm },
  sessionCard: {
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1,
    borderRadius: radii.card, padding: spacing.md, gap: spacing.sm, marginBottom: spacing.md,
  },
  sessionMessage: { color: colors.textMuted, fontSize: typography.label },
  sessionButton: {
    backgroundColor: colors.primaryDark, borderRadius: radii.button,
    alignItems: "center", justifyContent: "center", minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  sessionButtonText: { color: colors.surface, fontSize: typography.body, fontWeight: "700", textAlign: "center" },
  leaveButton: { alignItems: "center", justifyContent: "center", minHeight: layout.minTouchTarget, marginTop: spacing.sm },
  leaveButtonText: { color: colors.primaryDark, fontSize: typography.label, fontWeight: "700" },
  completedCard: {
    backgroundColor: colors.achievedMuted,
    borderColor: colors.achieved,
  },
  progressSummary: {
    color: colors.text,
    fontSize: typography.body,
    marginTop: spacing.sm,
  },
  exerciseStatus: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.sm,
    fontWeight: "700",
  },
  exerciseStatusComplete: { ...textStyles.label, color: colors.achieved, marginTop: spacing.sm },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl + spacing.md,
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
  },
  // Room for the floating "Coach's note" button so it never covers the last actions.
  contentWithNoteButton: { paddingBottom: spacing.xl + spacing.md + layout.minTouchTarget + spacing.lg },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontWeight: "700",
    marginTop: spacing.sm,
  },
  subtitleRow: {
    alignItems: "center",
    flexDirection: "row",
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  subtitleRowCompact: {
    alignItems: "flex-start",
    flexDirection: "column",
    gap: spacing.sm,
  },
  subtitleText: {
    flex: 1,
    marginTop: 0,
  },
  rowBetween: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    marginBottom: spacing.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  exerciseText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  exerciseName: textStyles.section,
  prescription: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontWeight: "700",
    marginTop: spacing.xs,
  },
  checkbox: {
    alignItems: "center",
    borderColor: colors.controlBorder,
    borderRadius: radii.control,
    borderWidth: 3,
    height: layout.minTouchTarget,
    justifyContent: "center",
    width: layout.minTouchTarget,
    flexShrink: 0,
  },
  checkboxCompleted: {
    backgroundColor: colors.achieved,
    borderColor: colors.achieved,
  },
  checkmark: {
    color: colors.surface,
    fontSize: typography.heading,
    fontWeight: "700",
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  buttonRowCompact: { flexDirection: "column" },
  buttonPressed: { opacity: 0.75 },
  finishButton: {
    alignItems: "center",
    backgroundColor: colors.primaryDark,
    borderRadius: radii.button,
    justifyContent: "center",
    marginTop: spacing.md,
    minHeight: layout.minTouchTarget + spacing.md,
  },
  finishButtonText: {
    color: colors.surface,
    fontSize: typography.body,
    fontWeight: "700",
  },
});
