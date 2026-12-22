import { useState } from "react";
import { useQuickAction } from "@/hooks/useQuickAction";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";
import { Keyboard, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";

import type { CheckIn } from "@/checkins/checkIn";
import { localDateString } from "@/checkins/checkInForm";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { GoalProgressBar } from "@/components/GoalProgressBar";
import { formatGoalDate, formatMeasurement, type FitnessGoal } from "@/goals/goal";
import {
  buildGoal,
  draftFromGoal,
  emptyGoalDraft,
  GOAL_TYPES,
  goalTypeInfo,
  validateGoal,
  type GoalDraft,
  type GoalField,
  type GoalValues,
} from "@/goals/goalForm";
import { describeGoalStanding, withGoalReadings } from "@/goals/goalProgress";
import type { LiftRecords } from "@/goals/liftRecords";
import { liftCatalog } from "@/workouts/exerciseCatalog";
import { ExercisePicker } from "@/components/WorkoutBuilderControls";
import { addGoal, deleteGoal, newGoalId, updateGoal } from "@/goals/goalStore";
import { UnsavedLabel, useDraftChanged, useGuardedNavigation, useUnsavedChanges } from "@/forms/UnsavedChanges";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

// Only one thing at a time: adding a goal, or editing / confirming deletion of one goal.
type GoalAction = { kind: "add" } | { id: string; kind: "edit" | "confirm-delete" } | null;

// K2F-130: the client's goals (sample data) with create, edit and delete.
export function GoalManager({ clientId, clientName, goals, checkIns, records, initiallyAdding, reveal }: {
  reveal: () => void;
  clientId: string; clientName: string; goals: readonly FitnessGoal[]; checkIns: readonly CheckIn[]; records?: LiftRecords; initiallyAdding: boolean;
}) {
  const [action, setAction] = useState<GoalAction>(initiallyAdding ? { kind: "add" } : null);
  const [feedback, setFeedback] = useState("");
  const { saved, confirmSave } = useSaveConfirmation(() => {
    setAction(null);
    setFeedback(`Goal saved for ${clientName}.`);
    reveal();
  });
  const leave = useGuardedNavigation();
  const open = (next: GoalAction) => leave(() => { setFeedback(""); setAction(next); });
  useQuickAction(() => { reveal(); open({ kind: "add" }); }, !saved);
  const { width, fontScale } = useWindowDimensions();

  const save = (values: GoalValues, previous?: FitnessGoal) => {
    const goal = buildGoal(previous?.id ?? newGoalId(), values, checkIns, localDateString(), previous, records);
    if (previous) updateGoal(clientId, goal);
    else addGoal(clientId, goal);
    confirmSave();
  };

  return (
    <View style={[styles.card, isCompactLayout(width, fontScale) && styles.compactCard]}>
      <View style={styles.headerRow}>
        <Text style={textStyles.meta}>Demo goals for {clientName} · reset on reload.</Text>
        {action?.kind !== "add" && (
          <ActionButton inline label="Add goal" disabled={saved} onPress={() => open({ kind: "add" })} />
        )}
      </View>

      {!!feedback && <Text accessibilityLiveRegion="polite" style={textStyles.label}>{feedback}</Text>}
      {action?.kind === "add" && (
        <GoalForm initialDraft={emptyGoalDraft()} records={records} saved={saved} onSave={save} onCancel={() => setAction(null)} />
      )}

      {goals.length === 0 && action?.kind !== "add" ? (
        <Text style={styles.empty}>No goals yet. Set a weight, lift PR, or measurement target.</Text>
      ) : null}

      {goals.map((goal) =>
        action?.kind === "edit" && action.id === goal.id ? (
          <GoalForm
            key={goal.id}
            initialDraft={draftFromGoal(goal)}
            previous={goal} records={records} saved={saved}
            onSave={(values) => save(values, goal)}
            onCancel={() => setAction(null)}
          />
        ) : (
          <GoalRow
            key={goal.id}
            goal={withGoalReadings(goal, checkIns, records)}
            recordsUnavailable={goal.type === "lift-pr" && !records}
            confirmingDelete={action?.kind === "confirm-delete" && action.id === goal.id}
            onEdit={() => open({ id: goal.id, kind: "edit" })}
            onAskDelete={() => open({ id: goal.id, kind: "confirm-delete" })}
            onCancelDelete={() => setAction(null)}
            onConfirmDelete={() => {
              deleteGoal(clientId, goal.id);
              setAction(null);
            }}
          />
        ),
      )}
    </View>
  );
}

type GoalRowProps = {
  goal: FitnessGoal;
  recordsUnavailable: boolean;
  confirmingDelete: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

function GoalRow({ goal, recordsUnavailable, confirmingDelete, onEdit, onAskDelete, onCancelDelete, onConfirmDelete }: GoalRowProps) {
  const { label } = goalTypeInfo(goal.type);
  // With the year, since a target can fall in the next calendar year.
  const targetDate = `${formatGoalDate(goal.targetDate)}, ${goal.targetDate.slice(0, 4)}`;
  const { progress, headline, detail, deadline } = describeGoalStanding(goal, localDateString());
  const achieved = progress.status === "achieved";

  return (
    <View style={styles.row}>
      <View accessible accessibilityLabel={`${goal.title}. ${label} goal, target ${formatMeasurement(goal.targetValue, goal.unit)} by ${targetDate}`}>
        <Text style={styles.rowType}>{label}</Text>
        <Text style={styles.rowTitle}>{goal.title}</Text>
        <Text style={styles.rowDetail}>
          Target {formatMeasurement(goal.targetValue, goal.unit)} by {targetDate}
        </Text>
      </View>

      {recordsUnavailable ? <Text style={textStyles.meta}>Workout history is not available yet.</Text> : <View style={[styles.standing, progress.status === "no-data" && styles.standingEmpty]}>
        <Text style={[styles.standingHeadline, achieved && styles.standingAchieved]}>{headline}</Text>
        {progress.status !== "no-data" && (
          <GoalProgressBar
            fraction={progress.fraction}
            percent={progress.percent}
            startValue={progress.startValue ?? progress.currentValue}
            currentValue={progress.currentValue}
            targetValue={goal.targetValue}
            unit={goal.unit}
            achieved={achieved}
          />
        )}
        <Text style={styles.rowDetail}>{detail}</Text>
        {deadline ? <Text style={styles.rowDetail}>{deadline}</Text> : null}
      </View>}

      {confirmingDelete ? (
        <View style={styles.confirm} accessibilityLiveRegion="polite">
          <Text style={styles.confirmText}>Delete “{goal.title}”? This can’t be undone.</Text>
          <ActionRow>
            <ActionButton label="Keep it" secondary onPress={onCancelDelete} />
            <ActionButton label="Delete goal" danger onPress={onConfirmDelete} />
          </ActionRow>
        </View>
      ) : (
        <ActionRow>
          <ActionButton label="Edit" secondary accessibilityLabel={`Edit ${goal.title}`} onPress={onEdit} />
          <ActionButton label="Delete" danger accessibilityLabel={`Delete ${goal.title}`} onPress={onAskDelete} />
        </ActionRow>
      )}
    </View>
  );
}

type GoalFormProps = {
  initialDraft: GoalDraft;
  saved: boolean;
  previous?: FitnessGoal; records?: LiftRecords;
  onSave: (values: GoalValues) => void;
  onCancel: () => void;
};

function GoalForm({ initialDraft, previous, records, saved, onSave, onCancel }: GoalFormProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<Partial<Record<GoalField, string>>>({});
  const info = goalTypeInfo(draft.type);
  const [pickingLift, setPickingLift] = useState(false);
  const dirty = useDraftChanged([draft.type, draft.lift ?? "", draft.targetValue, draft.targetDate]);
  const guard = useUnsavedChanges(dirty && !saved, onCancel, saved);

  const update = (field: GoalField) => (text: string) => {
    setDraft((current) => ({ ...current, [field]: text }));
    setErrors(({ [field]: _cleared, ...rest }) => rest);
  };

  const submit = () => {
    if (saved) return;
    const result = validateGoal(draft, localDateString(), records, previous);
    if (!result.ok) { setErrors(result.errors); return; }
    Keyboard.dismiss();
    onSave(result.values);
  };

  return (
    <View style={styles.form}>
      <Text style={styles.label} nativeID="goal-type-label">Goal type</Text>
      {dirty && (saved ? <Text style={textStyles.label}>Goal saved</Text> : <UnsavedLabel />)}
      <View style={styles.typeRow} accessibilityRole="radiogroup" accessibilityLabelledBy="goal-type-label">
        {GOAL_TYPES.map(({ type, label }) => {
          const selected = draft.type === type;
          return (
            <PulsePressable
              key={type}
              disabled={saved}
              accessibilityRole="radio"
              accessibilityLabel={label} aria-checked={selected}
              onPress={() => {
                if (selected) return;
                setDraft((current) => ({ type, targetValue: "", targetDate: current.targetDate }));
                setErrors({});
              }}
              pressColor={selected ? colors.primaryDeep : undefined}
              style={[styles.typeOption, selected && styles.typeOptionSelected]}
            >
              <Text style={[styles.typeOptionText, selected && styles.typeOptionTextSelected]}>{label}</Text>
            </PulsePressable>
          );
        })}
      </View>

      {draft.type === "lift-pr" && <>
        <Text style={textStyles.meta}>Track your heaviest confirmed set for one lift.</Text>
        <ActionButton secondary disabled={saved} label={draft.lift ?? "Choose a lift"} accessibilityLabel={draft.lift ? `Change lift: ${draft.lift}` : "Choose a lift"}
          onPress={() => { Keyboard.dismiss(); setPickingLift(true); }} />
        {!!errors.lift && <Text style={styles.error} accessibilityRole="alert">{errors.lift}</Text>}
        {pickingLift && <ExercisePicker title="Choose a lift" catalog={liftCatalog} allowCustom={false} onClose={() => setPickingLift(false)}
          onSelect={({ name }) => { update("lift")(name); setPickingLift(false); }} />}
      </>}
      <Field
        label={draft.type === "lift-pr" ? "Target PR (lb)" : `Target ${info.label.toLowerCase()} (${info.displayUnit})`}
        value={draft.targetValue}
        disabled={saved}
        error={errors.targetValue}
        placeholder={info.displayUnit === "lb" ? "e.g. 150" : "e.g. 30"}
        keyboardType="decimal-pad"
        onChangeText={update("targetValue")}
      />
      <Field
        label="Target date"
        hint="YYYY-MM-DD"
        value={draft.targetDate}
        disabled={saved}
        error={errors.targetDate}
        keyboardType="numbers-and-punctuation"
        onChangeText={update("targetDate")}
      />

      {Object.keys(errors).length > 0 ? (
        <Text style={styles.summary} accessibilityRole="alert">Nothing was saved. Fix the fields marked in red.</Text>
      ) : null}
      <ActionRow>
        <ActionButton label="Cancel" secondary disabled={saved} onPress={() => guard.leave(onCancel)} />
        <ActionButton label={previous ? "Update goal" : "Save goal"} success={saved} disabled={draft.type === "lift-pr" && !records} onPress={submit} />
      </ActionRow>
      {draft.type === "lift-pr" && !records && <Text style={textStyles.meta}>Workout history must load before you can save a PR goal.</Text>}
      {guard.confirmation}
    </View>
  );
}

type FieldProps = {
  label: string;
  hint?: string;
  value: string;
  error?: string;
  placeholder?: string;
  keyboardType: "decimal-pad" | "numbers-and-punctuation";
  disabled: boolean;
  onChangeText: (text: string) => void;
};

function Field({ label, hint, value, error, placeholder, keyboardType, disabled, onChangeText }: FieldProps) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={hint ? `${label}, ${hint}` : label}
        accessibilityHint={error}
        aria-invalid={!!error}
        editable={!disabled}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder ?? hint}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, error ? styles.inputError : null]}
        value={value}
      />
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    gap: spacing.md,
    padding: spacing.lg,
  },
  compactCard: { padding: spacing.md },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  empty: {
    color: colors.textMuted,
    fontSize: typography.body,
    lineHeight: typography.bodyLineHeight,
  },
  row: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  rowType: { ...textStyles.eyebrow, textTransform: "uppercase" },
  rowTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "700",
    marginTop: spacing.xs,
  },
  rowDetail: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },
  standing: {
    gap: spacing.xs,
  },
  standingEmpty: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.control,
    padding: spacing.md,
  },
  standingHeadline: {
    color: colors.primaryDark,
    fontSize: typography.body,
    fontWeight: "700",
  },
  standingAchieved: {
    color: colors.achieved,
  },
  confirm: {
    gap: spacing.sm,
  },
  confirmText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "600",
  },
  form: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.button,
    gap: spacing.md,
    padding: spacing.md,
  },
  label: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  typeOption: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.button,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget * 1.5,
    paddingHorizontal: spacing.md,
  },
  typeOptionSelected: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  typeOptionText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "600",
  },
  typeOptionTextSelected: {
    color: colors.surface,
    fontWeight: "700",
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    color: colors.text,
    fontSize: typography.body,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    color: colors.danger,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },
  summary: {
    backgroundColor: colors.dangerMuted,
    borderRadius: radii.control,
    color: colors.danger,
    fontSize: typography.label,
    fontWeight: "700",
    padding: spacing.sm,
  },
});
