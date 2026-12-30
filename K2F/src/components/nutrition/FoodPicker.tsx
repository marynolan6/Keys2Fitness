import { useEffect, useRef, useState } from "react";
import { Keyboard, StyleSheet, Text, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { ActionButton } from "@/components/ActionButton";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";
import { BuilderField } from "@/components/WorkoutBuilderControls";
import { sampleServings, searchFoods } from "@/nutrition/foodCatalog";
import { foodSearchEnabled, searchUsdaFoods } from "@/nutrition/foodApi";
import type { ClientNutrition, LibraryAction } from "@/nutrition/nutritionRepository";
import { foodKey, recentFoods } from "@/nutrition/recentFoods";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { nutritionAmount, nutritionLine, type FoodValues } from "@/utils/nutrition";
import { NutritionDialog } from "./NutritionDialog";
import { FoodMacroChips } from "./FoodMacroChips";

const collections = {
  Recent: "Recently logged foods", "Saved foods": "Your saved servings", "Sample catalog": "Food catalog",
} as const;
type SearchState = { status: "idle" | "loading" | "error" } | { status: "ready"; foods: FoodValues[] };
export type FoodFilter = { list: keyof typeof collections; query: string };
export type FoodLibraryProps = {
  diary: Pick<ClientNutrition, "entries" | "savedFoods">;
  onLibraryChange: (food: FoodValues, action: LibraryAction) => void;
};

export function FoodPicker({ diary, onLibraryChange, filter, onFilter, context, onChoose, onClose }: FoodLibraryProps & {
  filter: FoodFilter; onFilter: (filter: FoodFilter) => void; context: string;
  onChoose: (food: FoodValues | "manual") => void; onClose: () => void;
}) {
  const { list, query } = filter;
  const [error, setError] = useState("");
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const pending = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => { pending.current?.abort(); }, []);
  const isCatalog = list === "Sample catalog";
  const saved = new Set(diary.savedFoods.map(foodKey));
  const foods = list === "Recent" ? recentFoods(diary.entries) : list === "Sample catalog" ? sampleServings : diary.savedFoods;
  const results = search.status === "ready" ? search.foods : search.status === "loading" ? [] : searchFoods(query, foods);
  const canSearch = query.trim().length >= 2 && query.trim().length <= 100;
  function resetSearch() {
    pending.current?.abort();
    pending.current = undefined;
    setSearch({ status: "idle" });
  }
  function changeQuery(value: string) {
    resetSearch();
    onFilter({ list, query: value });
  }
  async function searchCatalog() {
    Keyboard.dismiss();
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setSearch({ status: "loading" });
    try {
      const foods = await searchUsdaFoods(query, controller.signal);
      if (!controller.signal.aborted) setSearch({ status: "ready", foods });
    } catch {
      if (!controller.signal.aborted) setSearch({ status: "error" });
    } finally {
      if (pending.current === controller) pending.current = undefined;
    }
  }
  const empty = list === "Recent" ? "Log your first food to start this list." : "Save a serving from Recent or Catalog to reuse it this session.";
  function browse(next: FoodFilter["list"]) { Keyboard.dismiss(); resetSearch(); setError(""); onFilter({ list: next, query: "" }); }
  function choose(food: FoodValues | "manual") { Keyboard.dismiss(); onChoose(food); }
  function change(food: FoodValues, action: LibraryAction) {
    try { onLibraryChange(food, action); setError(""); return true; }
    catch { setError("Could not update your food library. Try again."); return false; }
  }

  return <NutritionDialog title="Add food" closeLabel="Cancel" onClose={onClose} message={error}>
    <Text style={textStyles.meta}>{context}</Text>
    <View style={styles.filters}>{(Object.keys(collections) as FoodFilter["list"][]).map(name =>
      <ActionButton key={name} label={name === "Sample catalog" ? "Catalog" : name} selected={name === list}
        accessibilityLabel={name === "Sample catalog" ? "Catalog" : name} style={styles.filter}
        onPress={() => { if (name !== list) browse(name); }} />)}</View>
    <Text accessibilityRole="header" style={textStyles.section}>{collections[list]}</Text>
    {(isCatalog || !!foods.length) && <BuilderField label="Search by food name" value={query} onChange={changeQuery} />}
    {isCatalog && foodSearchEnabled && <>
      <Text style={textStyles.meta}>Search sends food names to USDA through Keys2Fitness. Do not include personal details.</Text>
      <ActionButton label="Search USDA" disabled={!canSearch || search.status === "loading"} onPress={searchCatalog} />
    </>}
    {isCatalog && <Text accessibilityLiveRegion="polite" style={textStyles.meta}>
      {search.status === "loading" ? "Searching USDA..." : search.status === "ready" ? "USDA estimates per 100 g."
        : search.status === "error" ? "USDA search failed. Retry or use sample foods." : "Sample nutrition values per serving."}
    </Text>}
    <ActionButton label="Enter food manually" secondary onPress={() => choose("manual")} />
    {search.status !== "loading" && <Text accessibilityLiveRegion="polite" style={textStyles.meta}>{!foods.length ? empty : !results.length ? "No matching foods."
      : `${results.length} ${results.length === 1 ? "food" : "foods"}`}</Text>}
    {!foods.length && list !== "Sample catalog" && <ActionButton label="Browse sample catalog" onPress={() => browse("Sample catalog")} />}
    {results.map(food => {
      const key = foodKey(food);
      return <View key={key} style={styles.food}>
        <PulsePressable accessibilityLabel={`Choose ${food.name}. ${food.serving ?? ""}. ${nutritionLine(food)}`}
          accessibilityHint="Review the serving and meal" onPress={() => choose(food)} style={styles.choice}>
          <View style={styles.foodHeading}>
            <Text style={styles.link}>{food.name}</Text>
            <Text style={styles.calories}>{nutritionAmount(food.calories)}{"\u00a0cal"}</Text>
          </View>
          <Text style={textStyles.meta}>{food.serving || "Serving not specified"}</Text>
          <FoodMacroChips totals={food} />
        </PulsePressable>
        {list === "Saved foods" ? <ActionButton secondary label="Remove" accessibilityLabel={`Remove saved ${food.name}`}
          onPress={() => change(food, "remove")} /> :
          <SaveFoodButton name={food.name} saved={saved.has(key)} onSave={() => change(food, "save")} />}
      </View>;
    })}
  </NutritionDialog>;
}

function SaveFoodButton({ name, saved, onSave }: { name: string; saved: boolean; onSave: () => boolean }) {
  const confirmation = useSaveConfirmation();
  return <ActionButton secondary label={saved ? "Saved" : "Save food"} disabled={saved} success={confirmation.saved}
    accessibilityLabel={`${saved ? "Saved" : "Save"} ${name}`} onPress={() => { if (onSave()) confirmation.confirmSave(); }} />;
}

const styles = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  filter: { flexGrow: 1 },
  food: { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1, borderRadius: radii.card, padding: spacing.sm, gap: spacing.xs },
  choice: { minHeight: layout.minTouchTarget, padding: spacing.sm, gap: spacing.xs, borderRadius: radii.control },
  foodHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  link: { ...textStyles.label, flexShrink: 1, maxWidth: "100%", color: colors.primaryDeep, textDecorationLine: "underline" },
  calories: { ...textStyles.label, color: colors.primaryDeep, fontVariant: ["tabular-nums"] },
});
