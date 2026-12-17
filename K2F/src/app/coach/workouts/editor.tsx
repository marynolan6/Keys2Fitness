import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useCoachClientsState } from "@/clients/clientStore";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { BrandedPage } from "@/components/BrandedPage";
import { BackButton } from "@/components/BackButton";
import { ExerciseOrderList } from "@/components/ExerciseOrderList";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { WorkoutAssignmentConfirmation } from "@/components/WorkoutAssignmentConfirmation";
import { WorkoutDateField } from "@/components/WorkoutDateField";
import { BuilderButton, BuilderField, ClientAssignmentPicker, ExercisePicker, PrescriptionStepper, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { ActionRow } from "@/components/ActionButton";
import { useWorkoutEditor } from "@/hooks/useWorkoutEditor";
import { UnsavedLabel, useDraftChanged, useUnsavedChanges } from "@/forms/UnsavedChanges";
import { workoutEditFields } from "@/workouts/workoutEditorReducer";
import { isCompactLayout, layout } from "@/theme";
import { assignmentForDisplay } from "@/workouts/workoutAssignmentLookup";
import type { ClientWorkoutAssignment, WorkoutTemplate } from "@/workouts/workoutLibraryModel";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";

export default function WorkoutEditorScreen() {
  const { templateId, clientId, assignmentId, returnTo } = useLocalSearchParams<{ templateId?: string; clientId?: string; assignmentId?: string; returnTo?: string }>();
  const router = useRouter();
  const close = () => {
    if (assignmentId && clientId && (returnTo === "client-workouts" || !router.canGoBack())) {
      router.dismissTo({ pathname: "/coach-client/[clientId]/workouts", params: { clientId } });
    } else if (router.canGoBack()) router.back();
    else router.replace("/coach/workouts");
  };
  const state = useWorkoutLibraryState();
  const template = state.data.templates.find((item) => item.id === templateId);
  const assignment = state.data.assignments.find((item) => item.id === assignmentId && item.clientId === clientId);
  if (state.status !== "ready" || (templateId && !template) || (assignmentId !== undefined && !assignment)) return <BrandedPage coach underNativeHeader
    title={state.status === "loading" ? "Loading workout…" : state.status === "error" ? "Library unavailable" : assignmentId !== undefined ? "Assignment unavailable" : "Template unavailable"}>
    {state.status === "error" && <><Text style={styles.error}>{state.error}</Text>
      <BuilderButton label="Retry library" onPress={() => { void workoutLibrary.load(); }} /></>}
    {state.status === "ready" && <BackButton accessibilityLabel="Back to workouts" onPress={close} />}
  </BrandedPage>;
  return <WorkoutEditorForm key={`${assignmentId ?? templateId ?? "new"}:${clientId ?? ""}`} template={template}
    assignment={assignment && { ...assignment, workout: assignmentForDisplay(assignment, state.data.templates) }} onClose={close} initialClientId={assignment ? undefined : clientId} />;
}

function WorkoutEditorForm({ template, assignment, initialClientId, onClose }: { template?: WorkoutTemplate; assignment?: ClientWorkoutAssignment; initialClientId?: string; onClose: () => void }) {
  const router = useRouter();
  const { clients, loadStatus } = useCoachClientsState();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const wideControls = !compact && width >= layout.maxContentWidth;
  const editor = useWorkoutEditor({ template, assignment, initialClientId, availableClientIds: clients.map((client) => client.id),
    onSaved: (result) => result === "assignment-updated" ? onClose() : router.dismissTo({ pathname: "/coach/workouts",
      params: { saved: String(Date.now()), clientId: result.assignments[0]?.clientId ?? initialClientId ?? "" } }) });
  const { draft, selectedClients, reusable, picker, errors, feedback, saving: savingNow, editExercise, setSelectedClients } = editor;
  const saving = savingNow || editor.reviewClients !== null;
  const dirty = useDraftChanged(workoutEditFields(editor.state)) && editor.state.workflow.status !== "saved";
  const guard = useUnsavedChanges(dirty, editor.discard, editor.state.workflow.status === "saving");
  const scroll = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const [dragging, setDragging] = useState(false);

  return <ThemedBackground><GestureHandlerRootView style={styles.screen}><KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <TabScrollView ref={scroll} scrollEnabled={!dragging} scrollEventThrottle={16} onScroll={e => { scrollY.current = e.nativeEvent.contentOffset.y; }}
      style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <K2FBrand coach />
      <PageTitle style={styles.title}>{assignment ? "Edit assignment" : template ? "Edit Workout" : "Build Workout"}</PageTitle>
      {dirty && <UnsavedLabel />}
      <Text style={styles.muted}>{assignment ? `${assignment.workout.title} for ${clients.find((client) => client.id === assignment.clientId)?.name ?? "this client"}. Exercise changes apply the next time the client starts this workout.` : "Build a reusable plan or assign a fresh copy to selected demo clients. All weights are in pounds."}</Text>
      <BuilderField label="Workout name" value={draft.title} disabled={saving} error={errors.title}
        onChange={(title) => editor.editField("title", title)} />
      {assignment && <>
        <WorkoutDateField value={draft.scheduledDate || undefined} onChange={(day) => editor.editField("scheduledDate", day ?? "")} disabled={saving} />
        <BuilderField label="Schedule note (optional)" value={draft.scheduleLabel ?? ""} disabled={saving}
          onChange={(value) => editor.editField("scheduleLabel", value)} />
      </>}
      <BuilderField label="Estimated duration (minutes, optional)" value={draft.durationMinutes} disabled={saving}
        error={errors.durationMinutes} keyboardType="number-pad" onChange={(durationMinutes) => editor.editField("durationMinutes", durationMinutes)} />
      <BuilderField label="Coach's workout note (shown to the client)" value={draft.notes} multiline disabled={saving}
        onChange={(notes) => editor.editField("notes", notes)} />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>Exercise order</Text>
        {errors.exercises && <Text accessibilityRole="alert" style={styles.error}>{errors.exercises}</Text>}
        {!draft.exercises.length && <Text style={styles.muted}>Add an exercise from the catalog or use a custom name.</Text>}
        {draft.exercises.length > 1 && <Text style={styles.muted}>Touch and hold an exercise, then drag it into place.</Text>}
        {draft.exercises.length > 0 && <ExerciseOrderList exercises={draft.exercises} disabled={saving} onMove={editor.moveExercise}
          scroll={scroll} scrollY={scrollY} onDragChange={setDragging} />}
        <BuilderButton label="Add exercise" secondary disabled={saving} onPress={() => editor.openPicker({ kind: "add" })} />
      </View>
      {draft.exercises.map((exercise) => <View key={exercise.id} style={styles.card}>
        <Text style={styles.heading}>{exercise.name}</Text>
        <BuilderField label="Exercise name" accessibilityLabel={`Exercise name for ${exercise.name}`} value={exercise.name} disabled={saving}
          error={errors[exercise.id + ".name"]} onChange={(name) => editExercise(exercise.id, { name })} />
        <View style={wideControls ? styles.actions : styles.field}>
          <PrescriptionStepper label="Sets" exerciseName={exercise.name} value={exercise.sets} min={1} max={50} disabled={saving}
            error={errors[exercise.id + ".sets"]} onChange={(sets) => editExercise(exercise.id, { sets })} />
          <PrescriptionStepper label="Reps" exerciseName={exercise.name} value={exercise.reps} min={1} max={200} disabled={saving}
            error={errors[exercise.id + ".reps"]} onChange={(reps) => editExercise(exercise.id, { reps })} />
          <PrescriptionStepper label="Weight (lb)" exerciseName={exercise.name} value={exercise.weightLb} min={0} max={2000} step={5} disabled={saving}
            error={errors[exercise.id + ".weightLb"]} onChange={(weightLb) => editExercise(exercise.id, { weightLb })} />
          <PrescriptionStepper label="Rest (seconds)" exerciseName={exercise.name} value={exercise.restSeconds ?? ""} min={0} max={3600} step={15} disabled={saving}
            error={errors[exercise.id + ".restSeconds"]} onChange={(restSeconds) => editExercise(exercise.id, { restSeconds })} />
        </View>
        <Text style={styles.muted}>Rest is the recovery after each set / before the next exercise. Leave weight or rest blank when not prescribed; 0 lb means bodyweight and 0 seconds means no rest.</Text>
        <BuilderField label="Instructions" accessibilityLabel={`Instructions for ${exercise.name}`} value={exercise.instructions} multiline disabled={saving}
          onChange={(instructions) => editExercise(exercise.id, { instructions })} />
        <BuilderField label={assignment ? "Client recommendation" : "Default coach recommendation (copied to new assignments)"} accessibilityLabel={`Coach notes for ${exercise.name}`} value={exercise.coachNotes} multiline disabled={saving}
          onChange={(coachNotes) => editExercise(exercise.id, { coachNotes })} />
        {!!exercise.alternative && <Text style={styles.muted}>Alternative: {exercise.alternative}</Text>}
        <ActionRow>
          <BuilderButton label={exercise.alternative ? "Change alternative" : "Add alternative"} accessibilityLabel={`Choose alternative for ${exercise.name}`} secondary disabled={saving} onPress={() => editor.openPicker({ kind: "alternative", id: exercise.id })} />
          {!!exercise.alternative && <BuilderButton label="Remove alternative" accessibilityLabel={`Remove alternative for ${exercise.name}`} secondary disabled={saving}
            onPress={() => editExercise(exercise.id, { alternative: undefined })} />}
          <BuilderButton label="Remove exercise" accessibilityLabel={`Remove ${exercise.name}`} secondary disabled={saving}
            onPress={() => editor.removeExercise(exercise.id)} />
        </ActionRow>
      </View>)}
      {!assignment && <View style={styles.card}>
        <Pressable accessibilityRole="checkbox" accessibilityLabel="Save as reusable template" accessibilityState={{ checked: reusable, disabled: saving }}
          disabled={saving} onPress={editor.toggleReusable} style={({ pressed }) => [styles.clientRow, pressed && styles.pressed]}>
          <View style={[styles.checkbox, reusable && styles.checkboxChecked]}>{reusable && <Text style={styles.check}>✓</Text>}</View>
          <Text style={[styles.label, styles.flex]}>Save as reusable template</Text>
        </Pressable>
        <Text style={styles.heading}>Assign to clients</Text>
        <ClientAssignmentPicker clients={clients} loadStatus={loadStatus} selected={selectedClients} onChange={setSelectedClients} disabled={saving} />
      </View>}
      {!!feedback && <Text accessibilityRole="alert" style={styles.error}>{feedback}</Text>}
      {!assignment && !reusable && !selectedClients.length && <Text style={styles.muted}>Select clients to assign without saving a reusable template.</Text>}
      <BuilderButton label={savingNow ? "Saving…" : assignment ? "Save assignment" : selectedClients.length ? `Assign workout · ${selectedClients.length} selected` : "Save template"}
        disabled={saving || (!assignment && !reusable && !selectedClients.length) || ((assignment !== undefined || selectedClients.length > 0) && loadStatus !== "ready")}
        onPress={() => editor.requestSave(clients)} />
      <BuilderButton label="Cancel edit" secondary disabled={saving} onPress={onClose} />
    </TabScrollView>
     {guard.confirmation}
     {picker && !guard.confirmation && <ExercisePicker title={picker.kind === "add" ? "Add exercise" : "Choose alternative exercise"}
      onClose={editor.closePicker} onSelect={editor.selectExercise} />}
     {editor.reviewClients && !guard.confirmation && editor.state.workflow.status !== "saved" && <WorkoutAssignmentConfirmation title={draft.title.trim()}
      summary={`${draft.exercises.length} ${draft.exercises.length === 1 ? "exercise" : "exercises"}${draft.durationMinutes ? ` · ${draft.durationMinutes} min` : ""}${reusable ? " · Also saves a reusable template" : ""}`}
      clients={editor.reviewClients} saving={savingNow} error={feedback} onConfirm={editor.confirmSave} onCancel={editor.cancelSave} />}
  </KeyboardAvoidingView></GestureHandlerRootView></ThemedBackground>;
}
