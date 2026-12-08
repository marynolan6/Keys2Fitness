import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BackButton } from "@/components/BackButton";
import { BuilderButton, BuilderField, builderStyles } from "@/components/WorkoutBuilderControls";
import { foodEntryErrors, meals, nutrientLabels, nutrients, type FoodEntry, type FoodValues, type Meal } from "@/utils/nutrition";
import { colors, layout, radii, spacing, typography } from "@/theme";
import { NutritionDialog } from "./NutritionDialog";
import { FoodPicker, type FoodFilter, type FoodLibraryProps } from "./FoodPicker";
import { PortionEditor } from "./PortionEditor";
import { foodCatalog } from "@/nutrition/foodCatalog";
import { UnsavedLabel, useDraftChanged, useUnsavedChanges } from "@/forms/UnsavedChanges";

export function FoodEntryEditor({ initialMeal, entry, initialList = "Recent", date, context, onSave, onDelete, onClose, ...library }: FoodLibraryProps & {
  initialList?: FoodFilter["list"];
  initialMeal: Meal; entry?: FoodEntry; date: string; context: string; onSave: (value: FoodEntry, saveToLibrary: boolean) => void; onDelete: (id: string) => void; onClose: () => void;
}) {
  const [meal, setMeal] = useState(initialMeal);
  const [id] = useState(() => entry?.id ?? `food-${Date.now()}-${Math.random()}`);
  const [filter, setFilter] = useState<FoodFilter>({ list: initialList, query: "" });
  const [choice, setChoice] = useState<FoodValues | "manual" | undefined>(entry);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [writeError, setWriteError] = useState("");
  const destination = `${context} · ${meal}`;
  if (!choice) return <FoodPicker {...library} context={destination} filter={filter} onFilter={setFilter} onChoose={setChoice} onClose={onClose} />;
  const values = choice === "manual" ? undefined : choice;
  const catalog = foodCatalog.find((food) => food.id === values?.catalogPortion?.foodId);
  const onBack = entry ? undefined : () => { setMeal(initialMeal); setSaveToLibrary(false); setChoice(undefined); setWriteError(""); };
  const commit = (values: FoodValues) => {
    try { onSave({ ...values, id, date, meal }, saveToLibrary); }
    catch { setWriteError("Could not save this food. Your edits are still here. Try again."); }
  };
  const deleteReview = entry && confirmDelete && <NutritionDialog title="Delete this food?" closeLabel="Keep food" message={writeError}
    onClose={() => { setConfirmDelete(false); setWriteError(""); }} primary={{ label: "Delete food", danger: true, onPress: () => {
      try { onDelete(entry.id); } catch { setWriteError("Could not delete this food. Try again."); }
    } }}>
    <Text style={builderStyles.label}>{entry.name}</Text>
    <Text style={builderStyles.muted}>{context} · {entry.meal}. Its nutrients will be removed from this day’s totals.</Text>
  </NutritionDialog>;
  const controls = <>
    <Text style={builderStyles.label}>Meal</Text>
    <View style={styles.meals} accessibilityRole="radiogroup" accessibilityLabel="Meal">
      {meals.map((choice) => <Pressable accessibilityRole="radio" accessibilityLabel={choice} aria-checked={choice === meal} key={choice}
        onPress={() => setMeal(choice)} style={({ pressed }) => [styles.meal, choice === meal && styles.selected, pressed && builderStyles.pressed]}>
        <Text style={[styles.mealText, choice === meal && styles.selectedText]}>{choice}</Text>
      </Pressable>)}
    </View>
    <BuilderButton label="Also save to my foods" selected={saveToLibrary} onPress={() => setSaveToLibrary(!saveToLibrary)} />
    {entry && <BuilderButton label={`Delete ${entry.name}`} secondary onPress={() => { setConfirmDelete(true); setWriteError(""); }} />}
  </>;
  const props = { context: destination, selectionChanged: meal !== initialMeal || saveToLibrary, deleteReview, writeError, onSave: commit, onClose, onBack, children: controls };
  return catalog && values?.catalogPortion ? <PortionEditor {...props} food={catalog} portion={values.catalogPortion} />
    : <ManualFoodEditor {...props} food={values} />;
}

function ManualFoodEditor({ food, context, selectionChanged, onBack, onClose, onSave, children, deleteReview, writeError }: {
  food?: FoodValues; context: string; selectionChanged: boolean; children: ReactNode; deleteReview?: ReactNode; writeError: string;
  onBack?: () => void; onClose: () => void; onSave: (values: FoodValues) => void;
}) {
  const [form, setForm] = useState(() => ({ name: food?.name ?? "", serving: food?.serving ?? "",
    calories: food?.calories.toString() ?? "", protein: food?.protein.toString() ?? "",
    carbs: food?.carbs.toString() ?? "", fats: food?.fats.toString() ?? "" }));
  const [attempted, setAttempted] = useState(false);
  const dirty = useDraftChanged(form) || selectionChanged;
  const guard = useUnsavedChanges(dirty, onClose);
  const errors = foodEntryErrors(form);
  function field(key: keyof typeof form, value: string) { setForm((current) => ({ ...current, [key]: value })); }
  function saveManual() {
    setAttempted(true);
    if (Object.keys(errors).length) return;
    onSave({ name: form.name.trim(), serving: form.serving.trim(),
      calories: Number(form.calories), protein: Number(form.protein), carbs: Number(form.carbs), fats: Number(form.fats) });
  }
  if (guard.confirmation || deleteReview) return <>{guard.confirmation || deleteReview}</>;
  const back = () => guard.leave(onBack ?? onClose);
  return <NutritionDialog title={!onBack ? "Edit food" : food ? "Log food again" : "Add food"} closeLabel="Cancel" onClose={() => guard.leave(onClose)} onBack={back}
    message={(attempted && Object.values(errors)[0]) || writeError}
    primary={{ label: !onBack ? "Save changes" : food ? "Add to diary" : "Save food", onPress: saveManual }}>
    {dirty && <UnsavedLabel />}
    {onBack && <BackButton accessibilityLabel="Back to food picker" onPress={back} />}
    <Text style={builderStyles.muted}>{context}</Text>
    {food && onBack && <Text style={builderStyles.muted}>These values are for the saved serving. Adjust them if your serving is different.</Text>}
    <BuilderField label="Food name" value={form.name} error={attempted ? errors.name : undefined} onChange={(value) => field("name", value)} />
    <BuilderField label="Serving" value={form.serving} error={attempted ? errors.serving : undefined} onChange={(value) => field("serving", value)} />
    {nutrients.map((key) => <BuilderField key={key} label={`${nutrientLabels[key].label} (${nutrientLabels[key].unit})`}
      value={form[key]} keyboardType="decimal-pad" error={attempted ? errors[key] : undefined} onChange={(value) => field(key, value)} />)}
    {children}
  </NutritionDialog>;
}

const styles = StyleSheet.create({
  meals: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  meal: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, paddingHorizontal: spacing.sm, justifyContent: "center", borderRadius: radii.control, backgroundColor: colors.surfaceMuted },
  selected: { backgroundColor: colors.primaryDark },
  mealText: { color: colors.primaryDark, fontSize: typography.label },
  selectedText: { color: colors.surface, fontWeight: "600" },
});
