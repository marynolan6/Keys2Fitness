import { nutrients, type FoodEntry, type FoodValues } from "../utils/nutrition";

const normalize = (text = "") => text.trim().replace(/\s+/g, " ").toLowerCase();

export function foodKey(food: FoodValues): string {
  if (food.catalogPortion) return `catalog:${food.catalogPortion.foodId}`;
  return JSON.stringify([normalize(food.name), normalize(food.serving), ...nutrients.map((key) => food[key])]);
}

export function foodSnapshot({ name, serving, calories, protein, carbs, fats, catalogPortion }: FoodValues): FoodValues {
  return { name, calories, protein, carbs, fats, ...(serving !== undefined && { serving }), ...(catalogPortion && { catalogPortion: { ...catalogPortion } }) };
}

export function recentFoods(entries: readonly FoodEntry[]): FoodValues[] {
  const recent = new Map<string, FoodValues>();
  // New entries append even when backdated. Editing an entry doesn't log it again.
  for (let i = entries.length - 1; i >= 0 && recent.size < 10; i--) {
    const entry = entries[i];
    const key = foodKey(entry);
    if (!recent.has(key)) recent.set(key, foodSnapshot(entry));
  }
  return [...recent.values()];
}
