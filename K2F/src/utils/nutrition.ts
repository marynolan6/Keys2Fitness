import { isCalendarDate } from "./calendarDate";

export const meals = ["Breakfast", "Lunch", "Dinner", "Snacks"] as const;
export type Meal = (typeof meals)[number];

export type FoodValues = NutritionTotals & {
  name: string;
  serving?: string;
  catalogPortion?: { foodId: string; unit: string; quantity: number; referenceFood?: CatalogFood };
};

export type FoodEntry = FoodValues & {
  id: string;
  date: string; // Local YYYY-MM-DD
  meal: Meal;
};

export const nutrients = ["calories", "protein", "carbs", "fats"] as const;
export type Nutrient = (typeof nutrients)[number];
export type NutritionTotals = Record<Nutrient, number>;
type Measure = { readonly unit: string; readonly amount: number };
export type CatalogFood = {
  readonly id: string; readonly name: string;
  // Each measure describes the same reference portion. The first is the default.
  readonly measures: readonly [Measure, ...Measure[]];
  readonly reference: Readonly<NutritionTotals>;
};
// Missing is different from an explicit zero target.
export type NutritionTargets = Record<Nutrient, number | null>;
export const nutrientLabels: Record<Nutrient, { label: string; unit: string }> = {
  calories: { label: "Calories", unit: "cal" },
  protein: { label: "Protein", unit: "g" },
  carbs: { label: "Carbohydrates", unit: "g" },
  fats: { label: "Fat", unit: "g" },
};

export const nutritionAmount = (value: number) => Number(value.toFixed(1)).toLocaleString();

export function nutritionLine(totals: NutritionTotals) {
  return `${nutritionAmount(totals.calories)} ${nutrientLabels.calories.unit} · Protein ${nutritionAmount(totals.protein)} g · Carbs ${nutritionAmount(totals.carbs)} g · Fat ${nutritionAmount(totals.fats)} g`;
}

export function saveFoodEntry(entries: FoodEntry[], food: FoodEntry, editing: boolean): FoodEntry[] {
  if (editing) return entries.map((entry) => entry.id === food.id ? food : entry);
  // The open form owns one id, including if Add is tapped twice.
  return entries.some((entry) => entry.id === food.id) ? entries : [...entries, food];
}

export function isNutritionAmount(input: string) {
  const text = input.trim();
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number(text) <= Number.MAX_SAFE_INTEGER;
}

export function foodEntryErrors(form: Record<"name" | "serving" | Nutrient, string>) {
  const errors: Partial<Record<keyof typeof form, string>> = {};
  if (!form.name.trim()) errors.name = "Enter a food name.";
  if (!form.serving.trim()) errors.serving = "Enter a serving, such as 1 bowl.";
  for (const key of nutrients) {
    if (!isNutritionAmount(form[key])) {
      errors[key] = `Enter ${nutrientLabels[key].label.toLowerCase()} as zero or a positive number.`;
    }
  }
  return errors;
}

export function compareNutrition(current: number, target: number | null) {
  if (target === null) return { status: "unassigned" as const, percent: null, remaining: null };
  if (target === 0) return { status: "zero-target" as const, percent: null, remaining: -current };
  return { status: "assigned" as const, percent: Math.min(100, Math.max(0, current / target * 100)), remaining: target - current };
}

export function diaryDateOrToday(requested: unknown, today: string): string {
  return typeof requested === "string" && isCalendarDate(requested) && requested <= today ? requested : today;
}

export function getDailyNutrition(entries: readonly FoodEntry[], date: string) {
  const byMeal: Record<Meal, FoodEntry[]> = { Breakfast: [], Lunch: [], Dinner: [], Snacks: [] };
  const mealCalories: Record<Meal, number> = { Breakfast: 0, Lunch: 0, Dinner: 0, Snacks: 0 };
  const totals: NutritionTotals = { calories: 0, protein: 0, carbs: 0, fats: 0 };
  let count = 0;
  for (const entry of entries) {
    if (entry.date !== date) continue;
    byMeal[entry.meal].push(entry);
    mealCalories[entry.meal] += entry.calories;
    count++;
    for (const nutrient of nutrients) totals[nutrient] += entry[nutrient];
  }
  return { byMeal, mealCalories, count, totals };
}
