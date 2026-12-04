import { Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { BuilderButton, BuilderField, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { sampleServings, searchFoods } from "@/nutrition/foodCatalog";
import type { ClientNutrition } from "@/nutrition/nutritionRepository";
import { foodKey, recentFoods } from "@/nutrition/recentFoods";
import { colors, isCompactLayout, layout, spacing } from "@/theme";
import { nutritionLine, type FoodValues } from "@/utils/nutrition";
import { NutritionDialog } from "./NutritionDialog";

const lists = ["Recent", "Favorites", "Sample catalog"] as const;
export type FoodFilter = { list: (typeof lists)[number]; query: string };
export type FoodLibraryProps = {
  diary: Pick<ClientNutrition, "entries" | "favorites">;
  onFavorite: (food: FoodValues, favorite: boolean) => void;
};

export function FoodPicker({ diary, onFavorite, filter, onFilter, context, onChoose, onClose }: FoodLibraryProps & {
  filter: FoodFilter; onFilter: (filter: FoodFilter) => void; context: string;
  onChoose: (food: FoodValues | "manual") => void; onClose: () => void;
}) {
  const { list, query } = filter;
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const foods = list === "Sample catalog" ? sampleServings : list === "Favorites" ? diary.favorites : recentFoods(diary.entries);
  const results = searchFoods(query, foods);
  const favorites = new Set(diary.favorites.map(foodKey));
  const empty = list === "Recent" ? "No recent foods yet. Log a food to see it here."
    : list === "Favorites" ? "No favorites yet. Choose Favorite beside a food to save it here." : "No sample foods available.";
  function choose(food: FoodValues | "manual") { Keyboard.dismiss(); onChoose(food); }

  return <NutritionDialog title={list === "Sample catalog" ? "Search foods" : "Add food"} closeLabel="Cancel" onClose={onClose}>
    <Text style={styles.muted}>{context}</Text>
    <View style={styles.actions}>{lists.map((name) => <BuilderButton key={name} label={name} selected={name === list}
      onPress={() => { if (name !== list) onFilter({ list: name, query: "" }); }} />)}</View>
    <Text style={styles.label}>{list === "Recent" ? "Recently logged foods" : list === "Favorites" ? "Favorite foods" : "Sample catalog · mock nutrition values"}</Text>
    {foods.length > 0 && <BuilderField label="Search by food name" value={query} onChange={(value) => onFilter({ list, query: value })} />}
    <BuilderButton label="Enter food manually" secondary onPress={() => choose("manual")} />
    <Text accessibilityLiveRegion="polite" style={styles.muted}>{!foods.length ? empty : !results.length
      ? `No foods match "${query.trim()}". Try another name or enter food manually.` : `${results.length} ${results.length === 1 ? "food" : "foods"}`}</Text>
    {results.map((food) => {
      const key = foodKey(food), favorite = favorites.has(key);
      const source = food.catalogPortion ? "Sample catalog" : "Manual entry";
      const serving = food.serving || "Serving not specified";
      const detail = `${source} · ${serving}. ${nutritionLine(food)}`;
      return <View key={key} style={[row.food, compact && styles.stacked]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Choose ${food.name}. ${detail}`}
          accessibilityHint="Review the serving before adding to your diary" onPress={() => choose(food)}
          style={({ pressed }) => [styles.catalogRow, !compact && styles.flex, pressed && styles.pressed]}>
          <Text style={[styles.label, row.link]}>{food.name}</Text>
          <Text style={styles.muted}>{source} · {serving}</Text>
          <Text style={styles.muted}>{nutritionLine(food)}</Text>
        </Pressable>
        <BuilderButton label="Favorite" selected={favorite} accessibilityLabel={`${favorite ? "Unfavorite" : "Favorite"} ${food.name}. ${detail}`}
          onPress={() => onFavorite(food, !favorite)} />
      </View>;
    })}
  </NutritionDialog>;
}

const row = StyleSheet.create({
  food: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: layout.minTouchTarget },
  link: { color: colors.primaryDeep, textDecorationLine: "underline" },
});
