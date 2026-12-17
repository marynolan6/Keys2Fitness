import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { BackButton } from "@/components/BackButton";
import { ActionRow } from "@/components/ActionButton";
import { BuilderButton, BuilderField, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { catalogPortion, portionLabel, type CatalogFood } from "@/nutrition/foodCatalog";
import { nutritionLine, type FoodValues } from "@/utils/nutrition";
import { NutritionDialog } from "./NutritionDialog";
import { UnsavedLabel, useUnsavedChanges } from "@/forms/UnsavedChanges";

export function PortionEditor({ food, portion, context, selectionChanged, onBack, onClose, onSave, children, deleteReview, writeError }: {
  food: CatalogFood; portion: NonNullable<FoodValues["catalogPortion"]>; context: string; selectionChanged: boolean; children: ReactNode; deleteReview?: ReactNode; writeError: string;
  onBack?: () => void; onClose: () => void; onSave: (values: FoodValues) => void;
}) {
  const [unit, setUnit] = useState(portion.unit);
  const [quantity, setQuantity] = useState(String(portion.quantity));
  const result = catalogPortion(food, quantity, unit);
  const selectedMeasure = food.measures.find((m) => m.unit === unit);
  const reference = food.measures[0];
  const dirty = selectionChanged || unit !== portion.unit || quantity !== String(portion.quantity);
  const guard = useUnsavedChanges(dirty, onClose);
  if (guard.confirmation || deleteReview) return <>{guard.confirmation || deleteReview}</>;
  const back = () => guard.leave(onBack ?? onClose);
  return <NutritionDialog title={onBack ? "Choose portion" : "Edit portion"} closeLabel="Cancel" onClose={() => guard.leave(onClose)} onBack={back}
    message={"error" in result ? result.error : writeError} primary={{ label: onBack ? "Add to diary" : "Save changes", disabled: "error" in result,
      onPress: () => { if ("values" in result) onSave(result.values); } }}>
    {dirty && <UnsavedLabel />}
    {onBack && <BackButton accessibilityLabel="Back to food picker" onPress={back} />}
    <Text style={styles.muted}>{context}</Text>
    <Text accessibilityRole="header" style={styles.heading}>{food.name}</Text>
    <Text style={styles.muted}>Sample values · Per {portionLabel(reference.amount, reference.unit)}: {nutritionLine(food.reference)}</Text>
    <BuilderField label="Quantity" value={quantity} keyboardType="decimal-pad" onChange={setQuantity} />
    <Text style={styles.label}>Serving unit</Text>
    <View style={styles.actions}>{food.measures.map((m) => <BuilderButton key={m.unit} label={m.unit} accessibilityLabel={`Use ${m.unit}`}
      selected={m.unit === unit} onPress={() => setUnit(m.unit)} />)}</View>
    {selectedMeasure && <ActionRow>{[0.5, 1, 2].map((n) => <BuilderButton key={n} secondary
      label={`${n === 0.5 ? "½" : n} ${n === 2 ? "portions" : "portion"}`} onPress={() => setQuantity(String(selectedMeasure.amount * n))} />)}</ActionRow>}
    {"values" in result && <View style={styles.card} accessibilityLiveRegion="polite">
      <Text style={styles.label}>Your portion: {result.values.serving}</Text><Text style={styles.muted}>{nutritionLine(result.values)}</Text>
    </View>}
    {children}
  </NutritionDialog>;
}
