import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { CoachClient } from "@/clients/mockClients";
import { reloadCoachClients, type ClientsLoadStatus } from "@/clients/clientStore";
import { ClientAvatar } from "@/components/ClientAvatar";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";
import { exerciseCatalog } from "@/workouts/exerciseCatalog";
import { ActionButton as BuilderButton } from "./ActionButton";

export { BuilderButton };

export function BuilderField({ label, value, onChange, multiline = false, error, keyboardType = "default", disabled = false, accessibilityLabel }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean;
  error?: string; keyboardType?: KeyboardTypeOptions; disabled?: boolean; accessibilityLabel?: string;
}) {
  return <View style={builderStyles.field}>
    <Text style={builderStyles.label}>{label}</Text>
    <TextInput accessibilityLabel={accessibilityLabel ?? label} accessibilityHint={error} aria-invalid={!!error} value={value} onChangeText={onChange} multiline={multiline}
      editable={!disabled} keyboardType={keyboardType} textAlignVertical={multiline ? "top" : "center"}
      style={[builderStyles.input, multiline && builderStyles.multiline, error && builderStyles.invalid]} />
    {error && <Text accessibilityRole="alert" style={builderStyles.error}>{error}</Text>}
  </View>;
}

export function PrescriptionStepper({ label, exerciseName, value, onChange, min, max, step = 1, error, disabled = false }: {
  label: string; exerciseName: string; value: string; onChange: (value: string) => void;
  min: number; max: number; step?: number; error?: string; disabled?: boolean;
}) {
  const adjust = (delta: number) => {
    const numeric = Number(value);
    onChange(String(Math.min(max, Math.max(min, (Number.isFinite(numeric) ? numeric : min) + delta))));
  };
  return <View style={builderStyles.stepperField}>
    <Text style={builderStyles.label}>{label}</Text>
    <View style={builderStyles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label} for ${exerciseName}`} disabled={disabled}
        onPress={() => adjust(-step)} style={({ pressed }) => [builderStyles.stepButton, pressed && builderStyles.pressed]}>
        <Text style={builderStyles.stepText}>−</Text>
      </Pressable>
      <TextInput accessibilityLabel={`${label} for ${exerciseName}`} value={value} onChangeText={onChange}
        keyboardType={step === 1 ? "number-pad" : "decimal-pad"} editable={!disabled}
        style={[builderStyles.stepInput, error && builderStyles.invalid]} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label} for ${exerciseName}`} disabled={disabled}
        onPress={() => adjust(step)} style={({ pressed }) => [builderStyles.stepButton, pressed && builderStyles.pressed]}>
        <Text style={builderStyles.stepText}>+</Text>
      </Pressable>
    </View>
    {error && <Text accessibilityRole="alert" style={builderStyles.error}>{error}</Text>}
  </View>;
}

export function ClientAssignmentPicker({ clients, loadStatus, selected, onChange, disabled = false }: {
  clients: readonly CoachClient[]; loadStatus: ClientsLoadStatus; selected: string[];
  onChange: (ids: string[]) => void; disabled?: boolean;
}) {
  if (loadStatus === "loading") return <Text style={builderStyles.muted}>Loading clients…</Text>;
  if (loadStatus === "error") return <View style={builderStyles.field}>
    <Text style={builderStyles.error}>Clients could not be loaded.</Text>
    <BuilderButton label="Retry clients" secondary onPress={reloadCoachClients} />
  </View>;
  if (!clients.length) return <Text style={builderStyles.muted}>No clients available to assign yet. You can still save a template.</Text>;
  return <View style={builderStyles.field}>{clients.map((client) => {
    const checked = selected.includes(client.id);
    return <Pressable key={client.id} accessibilityRole="checkbox" accessibilityLabel={`Assign to ${client.name}`}
      accessibilityState={{ checked, disabled }} disabled={disabled}
      onPress={() => onChange(checked ? selected.filter((id) => id !== client.id) : [...selected, client.id])}
      style={({ pressed }) => [builderStyles.clientRow, checked && builderStyles.selected, pressed && builderStyles.pressed]}>
      <View style={[builderStyles.checkbox, checked && builderStyles.checkboxChecked]}>
        {checked && <Text style={builderStyles.check}>✓</Text>}
      </View>
      <ClientAvatar name={client.name} size={layout.minTouchTarget} />
      <View style={builderStyles.flex}>
        <Text style={builderStyles.label}>{client.name}</Text>
        <Text style={builderStyles.muted}>{client.status === "inactive" ? "Inactive client" : client.goal}</Text>
      </View>
    </Pressable>;
  })}</View>;
}

export function ExercisePicker({ title, onSelect, onClose, catalog = exerciseCatalog, allowCustom = true }: {
  title: string; onSelect: (exercise: { name: string; instructions: string }) => void; onClose: () => void;
  catalog?: readonly { name: string; instructions: string }[]; allowCustom?: boolean;
}) {
  const [search, setSearch] = useState("");
  const insets = useSafeAreaInsets();
  const query = search.trim().toLowerCase();
  const results = catalog.filter((exercise) => exercise.name.toLowerCase().includes(query));
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={[builderStyles.overlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
      <View accessibilityViewIsModal style={builderStyles.modal}>
        <Text accessibilityRole="header" style={builderStyles.heading}>{title}</Text>
        <BuilderField label={allowCustom ? "Search exercises or enter a custom name" : "Search lifts"} value={search} onChange={setSearch} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={builderStyles.field}>
          {results.map((exercise) => <Pressable key={exercise.name} accessibilityRole="button"
            accessibilityLabel={`Choose ${exercise.name}`} onPress={() => onSelect(exercise)}
            style={({ pressed }) => [builderStyles.catalogRow, pressed && builderStyles.pressed]}>
            <Text style={builderStyles.label}>{exercise.name}</Text>
            <Text style={builderStyles.muted}>{exercise.instructions}</Text>
          </Pressable>)}
          {allowCustom && query.length > 0 && !catalog.some((exercise) => exercise.name.toLowerCase() === query) &&
            <BuilderButton label={`Use custom exercise: ${search.trim()}`} secondary
              onPress={() => onSelect({ name: search.trim(), instructions: "" })} />}
          {!results.length && <Text style={builderStyles.muted}>{allowCustom ? "No catalog matches. Use your custom name above." : "No lifts match. Try another name."}</Text>}
        </ScrollView>
        <BuilderButton label="Close exercise picker" secondary onPress={onClose} />
      </View>
    </View>
  </Modal>;
}

export const builderStyles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg,
    paddingBottom: spacing.xl, gap: spacing.md },
  title: { ...textStyles.page, flexShrink: 1 },
  heading: { ...textStyles.section, flexShrink: 1 },
  label: { ...textStyles.label, flexShrink: 1 },
  muted: textStyles.meta,
  feedback: { color: colors.primaryDark, fontSize: typography.body },
  error: { color: colors.danger, fontSize: typography.label },
  card: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.md },
  field: { gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  actions: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  flex: { flex: 1 },
  input: { backgroundColor: colors.surface, borderColor: colors.controlBorder, borderWidth: 1, borderRadius: radii.control,
    color: colors.text, fontSize: typography.body, minHeight: layout.minTouchTarget, padding: spacing.sm },
  multiline: { minHeight: layout.minTouchTarget * 2 },
  invalid: { borderColor: colors.danger },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
  selected: { backgroundColor: colors.surfaceMuted },
  clientRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm,
    borderRadius: radii.control, minHeight: layout.minTouchTarget },
  checkbox: { width: spacing.lg, height: spacing.lg, borderWidth: 1, borderColor: colors.primaryDark,
    borderRadius: spacing.xs, justifyContent: "center", alignItems: "center" },
  checkboxChecked: { backgroundColor: colors.primaryDark },
  check: { color: colors.surface, fontSize: typography.body },
  stepperField: { gap: spacing.xs, flexGrow: 1 },
  stepper: { flexDirection: "row", backgroundColor: colors.surfaceMuted, borderRadius: radii.control, alignItems: "center" },
  stepButton: { minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget, alignItems: "center", justifyContent: "center" },
  stepText: { color: colors.primaryDark, fontSize: typography.heading },
  stepInput: { flex: 1, minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget, textAlign: "center",
    color: colors.text, fontSize: typography.body, borderWidth: 1, borderColor: colors.border, borderRadius: radii.control },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing.md },
  modal: { width: "100%", maxWidth: layout.maxContentWidth, maxHeight: "100%", backgroundColor: colors.surface,
    borderRadius: radii.card, padding: spacing.md, gap: spacing.md },
  catalogRow: { minHeight: layout.minTouchTarget, padding: spacing.md, gap: spacing.xs,
    backgroundColor: colors.surfaceMuted, borderRadius: radii.control },
});
