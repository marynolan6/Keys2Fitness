import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { colors, isCompactLayout, layout, radii, spacing, typography } from "@/theme";
import type { WorkoutExercise } from "@/workouts/workout";
import { isValidPerformanceValue, prescribedSetDefaults, type PerformanceField } from "@/workouts/setPerformance";
import { performedExerciseName } from "@/workouts/exerciseAlternative";

type Props = {
  exercise: WorkoutExercise;
  disabled: boolean;
  onChange: (setId: string, field: PerformanceField, value: string) => void;
  onAdd: () => void;
  onRemove: () => void;
  onToggle: (setId: string) => void;
};

export function ExerciseSetEntries({ exercise, disabled, onChange, onAdd, onRemove, onToggle }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const name = performedExerciseName(exercise);
  const rows = exercise.actualSets ?? [];
  const defaults = prescribedSetDefaults(exercise);

  function change(setId: string, field: PerformanceField, value: string) {
    if (disabled) return;
    // A decimal keypad can start with a dot; keep that editable as 0.
    const next = field === "actualWeightLb" && value === "." ? "0." : value;
    const key = `${setId}:${field}`;
    const error = isValidPerformanceValue(field, next) ? "" : field === "actualReps"
      ? "Use zero or a positive whole number." : "Use zero or a positive number in pounds.";
    setErrors((current) => ({ ...current, [key]: error }));
    if (!error) onChange(setId, field, next);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Your performed sets</Text>
      <Text style={styles.hint}>Check a set to record the suggested reps and weight, or enter what you did first.</Text>
      {rows.length === 0 && <Text style={styles.hint}>No performed sets. Add a set to record your workout.</Text>}
      {rows.map((set, index) => (
        <View key={set.id} style={[styles.setCard, set.completed && styles.completedCard]}>
          <View style={styles.rowHeader}>
            <View style={styles.flex}>
              <Text accessibilityRole="header" style={styles.setNumber}>Set {index + 1}</Text>
              <Text style={styles.hint}>{set.completed ? "Completed" : "Not complete"}</Text>
            </View>
            <Pressable accessibilityRole="checkbox"
              accessibilityLabel={`${name}, set ${index + 1} completed`}
              accessibilityHint={set.completed ? "Uncheck to reopen this set. Your values stay in the log." : "Confirms this set using your entries or the suggested values."}
              accessibilityState={{ checked: !!set.completed, disabled }} disabled={disabled}
              onPress={() => {
                setErrors((current) => ({ ...current, [`${set.id}:actualReps`]: "", [`${set.id}:actualWeightLb`]: "" }));
                onToggle(set.id);
              }}
              style={({ pressed }) => [styles.checkbox, set.completed && styles.checkboxCompleted, pressed && styles.pressed]}>
              {set.completed && <Text style={styles.checkmark}>✓</Text>}
            </Pressable>
          </View>
          <View style={[styles.fields, compact && styles.fieldsCompact]}>
            {(["actualReps", "actualWeightLb"] as const).map((field) => {
              const reps = field === "actualReps";
              const label = reps ? "Actual reps" : "Actual weight (lb)";
              const suggestion = set.completed ? "" : defaults[field];
              const error = errors[`${set.id}:${field}`];
              return <View key={field} style={[styles.field, !compact && styles.flex]}>
                <Text style={styles.label}>{label}</Text>
                <TextInput
                  accessibilityLabel={`${name}, set ${index + 1}, ${label.toLowerCase()}`}
                  accessibilityHint={error || (suggestion ? `Suggested: ${suggestion}. Check the set to accept.` : "Enter your performed value.")}
                  editable={!disabled} returnKeyType="done"
                  keyboardType={reps ? "number-pad" : "decimal-pad"} inputMode={reps ? "numeric" : "decimal"}
                  placeholder={suggestion || "—"} placeholderTextColor={colors.textMuted} value={set[field]}
                  onChangeText={(value) => change(set.id, field, value)}
                  style={[styles.input, disabled && styles.inputDisabled, !!error && styles.inputError]}
                />
                {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
              </View>;
            })}
          </View>
        </View>
      ))}
      <View style={[styles.fields, compact && styles.fieldsCompact]}>
        <SetButton label="+ Add Set" accessibilityLabel={`Add performed set to ${name}`}
          disabled={disabled} onPress={onAdd} />
        <SetButton label="− Remove Set" accessibilityLabel={`Remove last performed set from ${name}`}
          disabled={disabled || rows.length === 0} onPress={onRemove} />
      </View>
      <Text style={styles.hint}>Remove Set removes the last row.</Text>
    </View>
  );
}

function SetButton({ label, accessibilityLabel, disabled, onPress }: {
  label: string; accessibilityLabel: string; disabled: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, disabled && styles.inputDisabled, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.md, gap: spacing.sm },
  heading: { color: colors.text, fontSize: typography.body, fontWeight: "700" },
  hint: { color: colors.textMuted, fontSize: typography.label },
  setCard: { borderColor: colors.border, borderWidth: 1, borderRadius: radii.control, padding: spacing.sm, gap: spacing.sm },
  completedCard: { backgroundColor: colors.achievedMuted, borderColor: colors.achieved },
  rowHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { flex: 1 },
  checkbox: { minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget, borderRadius: radii.control, borderColor: colors.primaryDark, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  checkboxCompleted: { backgroundColor: colors.primaryDark },
  checkmark: { color: colors.surface, fontSize: typography.heading, fontWeight: "700" },
  setNumber: { color: colors.primaryDark, fontSize: typography.body, fontWeight: "700" },
  fields: { flexDirection: "row", gap: spacing.sm },
  fieldsCompact: { flexDirection: "column" },
  field: { gap: spacing.xs },
  label: { color: colors.text, fontSize: typography.label },
  input: {
    color: colors.text, backgroundColor: colors.surface, borderColor: colors.textMuted, borderWidth: 1,
    borderRadius: radii.control, minHeight: layout.minTouchTarget, fontSize: typography.body,
    padding: spacing.sm,
  },
  inputDisabled: { backgroundColor: colors.surfaceMuted },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: typography.label },
  button: {
    flexGrow: 1, flexBasis: 0, backgroundColor: colors.surfaceMuted, borderRadius: radii.button,
    justifyContent: "center", alignItems: "center", minHeight: layout.minTouchTarget,
    padding: spacing.sm,
  },
  buttonText: { color: colors.primaryDark, fontSize: typography.label, fontWeight: "700", textAlign: "center" },
  pressed: { opacity: 0.75 },
});
