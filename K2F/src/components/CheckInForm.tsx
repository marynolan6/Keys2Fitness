import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Keyboard, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { Expandable } from "@/components/Expandable";
import { useDraftChanged, useUnsavedChanges } from "@/forms/UnsavedChanges";

import {
  CHECK_IN_MEASUREMENTS,
  validateCheckIn,
  type CheckInDraft,
  type CheckInField,
  type CheckInValues,
} from "@/checkins/checkInForm";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

type CheckInFormProps = {
  initialDraft: CheckInDraft;
  today: string;
  isEditing: boolean;
  saving?: boolean;
  saved: boolean;
  // Shown when saving fails; the draft stays filled in so nothing is lost.
  saveError?: string;
  onSave: (values: CheckInValues) => void;
  onCancel: () => void;
};

export function CheckInForm({ initialDraft, today, isEditing, saving, saved, saveError, onSave, onCancel }: CheckInFormProps) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<Partial<Record<CheckInField, string>>>({});
  const [showMeasurements, setShowMeasurements] = useState(() => CHECK_IN_MEASUREMENTS.some(({ key }) => !!initialDraft[key]));
  const busy = saving || saved;
  const dirty = useDraftChanged(draft);
  const guard = useUnsavedChanges(dirty && !saved, onCancel, busy);

  const update = (field: CheckInField) => (text: string) => {
    setDraft((current) => ({ ...current, [field]: text }));
    setErrors(({ [field]: _cleared, ...rest }) => rest);
  };

  const submit = () => {
    if (busy) return;
    const result = validateCheckIn(draft, today);
    if (!result.ok) {
      setErrors(result.errors);
      if (CHECK_IN_MEASUREMENTS.some(({ key }) => result.errors[key])) setShowMeasurements(true);
      return;
    }
    Keyboard.dismiss();
    onSave(result.values);
  };

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={textStyles.section}>{isEditing ? "Edit check-in" : "New check-in"}</Text>
      <View style={[styles.row, compact && styles.stacked]}>
        <Field compact={compact} disabled={busy} label="Date" hint="YYYY-MM-DD" value={draft.date} error={errors.date} onChangeText={update("date")}
          keyboardType="numbers-and-punctuation" />
        <Field compact={compact} disabled={busy} label="Weight (lb)" value={draft.weight} error={errors.weight} onChangeText={update("weight")}
          placeholder="e.g. 165.5" keyboardType="decimal-pad" autoFocus={!isEditing && !compact} />
      </View>

      <PulsePressable accessibilityLabel={showMeasurements ? "Hide measurements" : "Body measurements (optional)"}
        aria-expanded={showMeasurements} disabled={busy} onPress={() => setShowMeasurements(!showMeasurements)}
        style={styles.toggle}>
        <Text style={styles.measurements}>Body measurements (optional)</Text>
        <SymbolView name={showMeasurements ? { ios: "minus", android: "remove", web: "remove" } : { ios: "plus", android: "add", web: "add" }}
          size={spacing.lg} tintColor={colors.primaryDark} aria-hidden accessible={false} />
      </PulsePressable>
      <Expandable expanded={showMeasurements}><View style={[styles.row, compact && styles.stacked]}>
        {CHECK_IN_MEASUREMENTS.map(({ key, label }) => (
          <Field key={key} compact={compact} disabled={busy} label={`${label} (in)`} value={draft[key]} error={errors[key]} onChangeText={update(key)}
            placeholder="—" keyboardType="decimal-pad" />
        ))}
      </View></Expandable>

      {Object.keys(errors).length > 0 ? (
        <Text style={styles.summary} accessibilityRole="alert">Check the fields with an error before saving.</Text>
      ) : null}
      {saveError ? <Text style={styles.error} accessibilityLiveRegion="polite">{saveError}</Text> : null}
      <ActionRow>
        <ActionButton label="Cancel" secondary disabled={busy} onPress={() => guard.leave(onCancel)} />
        <ActionButton label={isEditing ? "Update check-in" : "Save check-in"} saving={saving} success={saved} onPress={submit} />
      </ActionRow>
      {guard.confirmation}
    </View>
  );
}

type FieldProps = {
  // Stacked fields size to their content; side-by-side fields share the row equally.
  compact: boolean;
  disabled: boolean;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  placeholder?: string;
  keyboardType: "decimal-pad" | "numbers-and-punctuation";
  autoFocus?: boolean;
  onChangeText: (text: string) => void;
};

function Field({ compact, disabled, label, hint, value, error, placeholder, keyboardType, autoFocus, onChangeText }: FieldProps) {
  return (
    <View style={compact ? null : styles.rowField}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={hint ? `${label}, ${hint}` : label}
        editable={!disabled} aria-invalid={!!error} accessibilityHint={error}
        autoFocus={autoFocus}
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
  form: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderColor: colors.border,
    borderWidth: 1,
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stacked: {
    flexDirection: "column",
  },
  rowField: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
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
  toggle: { minHeight: layout.minTouchTarget, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.control },
  measurements: { ...textStyles.label, color: colors.textMuted, flex: 1 },
});
