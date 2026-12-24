import { useReducer } from "react";
import { Text, View } from "react-native";
import { BuilderButton, BuilderField, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { createNutritionEditorState, nutritionEditorReducer } from "@/nutrition/nutritionEditorReducer";
import { validateNutritionPlan, type NutritionPlan } from "@/nutrition/nutritionPlan";
import { nutritionRepository } from "@/nutrition/nutritionStore";
import { nutrients, nutrientLabels } from "@/utils/nutrition";
import { UnsavedLabel, useDraftChanged, useUnsavedChanges } from "@/forms/UnsavedChanges";

export function NutritionPlanEditor({ clientId, plan, onClose, onSaved }: {
  clientId: string; plan: NutritionPlan; onClose: () => void; onSaved: () => void;
}) {
  const [state, dispatch] = useReducer(nutritionEditorReducer, plan, createNutritionEditorState);
  const dirty = useDraftChanged(state.draft) && state.status !== "saved";
  const guard = useUnsavedChanges(dirty, () => dispatch({ type: "discard", plan }));
  function save() {
    if (state.status === "saved") return;
    const errors = validateNutritionPlan(state.draft);
    if (Object.keys(errors).length) { dispatch({ type: "invalid", errors }); return; }
    try {
      nutritionRepository.savePlan(clientId, state.draft, state.expectedRevision);
      dispatch({ type: "saved" });
      guard.markSaved();
      onSaved();
    } catch (cause) { dispatch({ type: "failed", message: cause instanceof Error ? cause.message : "The plan could not be updated." }); }
  }
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>Edit daily targets</Text>
    {dirty && <UnsavedLabel />}
    <Text style={styles.muted}>Leave a field blank to unassign its target. Enter 0 to set a zero target.</Text>
    {nutrients.map((key) => <BuilderField key={key} label={`${nutrientLabels[key].label} target (${key === "calories" ? "kcal" : nutrientLabels[key].unit})`}
      keyboardType="decimal-pad" value={state.draft.targets[key]} error={state.errors[key]}
      onChange={(value) => dispatch({ type: "target", key, value })} />)}
    <BuilderField label="Coach nutrition tips" multiline value={state.draft.tip} onChange={(value) => dispatch({ type: "tip", value })} />
    {!!state.message && <Text accessibilityRole="alert" style={styles.error}>{state.message}</Text>}
    <BuilderButton label="Save nutrition plan" onPress={save} />
    <BuilderButton label="Cancel" accessibilityLabel="Cancel nutrition changes" secondary onPress={onClose} />
    {guard.confirmation}
  </View>;
}
