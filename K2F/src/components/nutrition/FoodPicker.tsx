import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { ConfirmationPulse } from "@/components/ConfirmationPulse";
import { BuilderField } from "@/components/WorkoutBuilderControls";
import { sampleServings, searchFoods } from "@/nutrition/foodCatalog";
import type { ClientNutrition, LibraryAction } from "@/nutrition/nutritionRepository";
import { foodKey, recentFoods } from "@/nutrition/recentFoods";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { nutritionAmount, nutritionLine, type FoodValues } from "@/utils/nutrition";
import { NutritionDialog } from "./NutritionDialog";

const collections = {
  Recent: "Recently logged foods", "Saved foods": "Your saved servings", Favorites: "Your favorite foods", "Sample catalog": "Sample food catalog",
} as const;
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
  const { width, fontScale } = useWindowDimensions();
  const [error, setError] = useState("");
  const stored = new Map(diary.savedFoods.map((row) => [foodKey(row.food), row]));
  const foods = list === "Recent" ? recentFoods(diary.entries) : list === "Sample catalog" ? sampleServings
    : diary.savedFoods.filter(row => list !== "Favorites" || row.favorite).map(row => row.food);
  const results = searchFoods(query, foods);
  const empty = list === "Recent" ? "Log your first food to start this list." : list === "Favorites" ? "Tap Favorite on any food to find it here."
    : "Save a serving from the catalog or while logging a meal.";
  function browse(next: FoodFilter["list"]) { Keyboard.dismiss(); setError(""); onFilter({ list: next, query: "" }); }
  function choose(food: FoodValues | "manual") { Keyboard.dismiss(); onChoose(food); }
  function change(food: FoodValues, action: LibraryAction) {
    try { onLibraryChange(food, action); setError(""); }
    catch { setError("Could not update your saved foods. Try again."); }
  }

  return <NutritionDialog title="Add food" closeLabel="Cancel" onClose={onClose} message={error}>
    <Text style={textStyles.meta}>{context}</Text>
    <View style={styles.filters}>{(Object.keys(collections) as FoodFilter["list"][]).map(name =>
      <ActionButton key={name} label={name === "Sample catalog" ? "Catalog" : name} selected={name === list}
        accessibilityLabel={name} style={[styles.filter, (width < layout.maxContentWidth || fontScale >= layout.largeFontScale) && styles.twoAcross]}
        onPress={() => { if (name !== list) browse(name); }} />)}</View>
    <Text accessibilityRole="header" style={textStyles.section}>{collections[list]}</Text>
    {list === "Sample catalog" && <Text style={textStyles.meta}>Sample nutrition values per serving.</Text>}
    {!!foods.length && <BuilderField label="Search by food name" value={query} onChange={value => onFilter({ list, query: value })} />}
    <ActionButton label="Enter food manually" secondary onPress={() => choose("manual")} />
    <Text accessibilityLiveRegion="polite" style={textStyles.meta}>{!foods.length ? empty : !results.length ? `No foods match “${query.trim()}”.`
      : `${results.length} ${results.length === 1 ? "food" : "foods"}`}</Text>
    {!foods.length && list !== "Sample catalog" && <ActionButton label="Browse sample catalog" onPress={() => browse("Sample catalog")} />}
    {results.map(food => {
      const key = foodKey(food), saved = stored.get(key), favorite = !!saved?.favorite;
      return <View key={key} style={styles.food}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Choose ${food.name}. ${food.serving ?? ""}. ${nutritionLine(food)}`}
          accessibilityHint="Review the serving and meal" onPress={() => choose(food)} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
          <Text style={styles.link}>{food.name}</Text>
          <Text style={textStyles.meta}>{food.serving || "Serving not specified"} · {nutritionAmount(food.calories)} cal</Text>
          <Text style={textStyles.meta}>Protein {nutritionAmount(food.protein)} g · Carbs {nutritionAmount(food.carbs)} g · Fat {nutritionAmount(food.fats)} g</Text>
        </Pressable>
        <ActionRow>
          {saved && list !== "Saved foods" ? <Text style={styles.saved}>Saved</Text> :
            <ActionButton label={saved ? "Remove" : "Save food"} secondary
              accessibilityLabel={`${saved ? "Remove saved" : "Save"} ${food.name}`} onPress={() => change(food, saved ? "remove" : "save")} />}
          <ActionButton label="Favorite" selected={favorite} style={styles.favorite}
            leadingIcon={favorite && <ConfirmationPulse><Text aria-hidden style={styles.heart}>♥</Text></ConfirmationPulse>}
            accessibilityLabel={`${favorite ? "Unfavorite" : "Favorite"} ${food.name}`}
            onPress={() => change(food, favorite ? "unfavorite" : "favorite")} />
        </ActionRow>
      </View>;
    })}
  </NutritionDialog>;
}

const styles = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  filter: { flexGrow: 1, flexBasis: layout.minTouchTarget * 2, maxWidth: "100%", paddingHorizontal: spacing.sm },
  twoAcross: { flexBasis: "44%" },
  food: { borderColor: colors.border, borderWidth: 1, borderRadius: radii.card, padding: spacing.sm, gap: spacing.xs },
  choice: { minHeight: layout.minTouchTarget, padding: spacing.sm, gap: spacing.xs, borderRadius: radii.control },
  pressed: { backgroundColor: colors.surfaceMuted }, link: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  favorite: { flexDirection: "row", gap: spacing.xs },
  heart: { ...textStyles.body, color: colors.danger },
  saved: { ...textStyles.label, color: colors.primaryDeep, alignSelf: "center", paddingHorizontal: spacing.sm },
});
