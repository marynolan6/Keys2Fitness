import type { FoodValues, NutritionTotals } from "../utils/nutrition";

type Measure = { readonly unit: string; readonly amount: number };
export type CatalogFood = {
  readonly id: string; readonly name: string;
  // Each measure describes the same reference portion. The first is the default.
  readonly measures: readonly [Measure, ...Measure[]];
  readonly reference: Readonly<NutritionTotals>;
};

// Illustrative diary fixtures, not a production nutrition database.
export const foodCatalog: readonly CatalogFood[] = [
  { id: "oats", name: "Rolled oats (dry)", measures: [{ unit: "cup", amount: 0.5 }, { unit: "tbsp", amount: 8 }],
    reference: { calories: 150, protein: 5, carbs: 27, fats: 3 } },
  { id: "yogurt", name: "Plain Greek yogurt", measures: [{ unit: "cup", amount: 0.75 }, { unit: "tbsp", amount: 12 }],
    reference: { calories: 100, protein: 17, carbs: 6, fats: 0 } },
  { id: "banana", name: "Banana", measures: [{ unit: "medium banana", amount: 1 }, { unit: "oz", amount: 4.2 }],
    reference: { calories: 105, protein: 1.3, carbs: 27, fats: 0.4 } },
  { id: "eggs", name: "Hard-boiled egg", measures: [{ unit: "large egg", amount: 1 }],
    reference: { calories: 78, protein: 6.3, carbs: 0.6, fats: 5.3 } },
  { id: "chicken", name: "Grilled chicken breast", measures: [{ unit: "oz", amount: 3 }],
    reference: { calories: 140, protein: 26, carbs: 0, fats: 3 } },
  { id: "rice", name: "Cooked brown rice", measures: [{ unit: "cup", amount: 1 }, { unit: "tbsp", amount: 16 }],
    reference: { calories: 216, protein: 5, carbs: 45, fats: 1.8 } },
  { id: "beans", name: "Cooked black beans", measures: [{ unit: "cup", amount: 0.5 }, { unit: "tbsp", amount: 8 }],
    reference: { calories: 114, protein: 7.6, carbs: 20.4, fats: 0.5 } },
  { id: "tofu", name: "Firm tofu", measures: [{ unit: "oz", amount: 3 }],
    reference: { calories: 80, protein: 9, carbs: 2, fats: 4.5 } },
  { id: "broccoli", name: "Steamed broccoli", measures: [{ unit: "cup", amount: 1 }],
    reference: { calories: 55, protein: 3.7, carbs: 11.2, fats: 0.6 } },
  { id: "peanut-butter", name: "Peanut butter", measures: [{ unit: "tbsp", amount: 2 }, { unit: "tsp", amount: 6 }],
    reference: { calories: 190, protein: 8, carbs: 7, fats: 16 } },
];

export function searchFoods<T extends { name: string }>(query: string, foods: readonly T[]) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return foods.filter(({ name }) => words.every((word) => name.toLowerCase().includes(word)));
}

export function portionLabel(quantity: number, unit: string): string {
  return `${quantity} ${unit}${quantity !== 1 && !["oz", "tbsp", "tsp"].includes(unit) ? "s" : ""}`;
}

function servingValues(food: CatalogFood, quantity: number, unit: string, totals: NutritionTotals): FoodValues {
  return { ...totals, name: food.name, serving: portionLabel(quantity, unit), catalogPortion: { foodId: food.id, quantity, unit } };
}

export const sampleServings = foodCatalog.map((food) => servingValues(food, food.measures[0].amount, food.measures[0].unit, food.reference));

export function catalogPortion(food: CatalogFood, text: string, unit: string): { values: FoodValues } | { error: string } {
  const raw = text.trim();
  const quantity = Number(raw);
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(quantity) || quantity <= 0) {
    return { error: "Enter a quantity greater than zero, such as 0.5 or 2." };
  }
  const measure = food.measures.find((m) => m.unit === unit);
  if (!measure) return { error: "Choose a listed serving unit." };
  const servings = quantity / measure.amount;
  if (servings > 100) return { error: "Use 100 reference portions or fewer in one entry." };
  const scale = (value: number) => Math.round(value * servings * 10) / 10;
  const { calories, protein, carbs, fats } = food.reference;
  const values = servingValues(food, quantity, unit, { calories: scale(calories), protein: scale(protein), carbs: scale(carbs), fats: scale(fats) });
  if (calories > 0 && !values.calories) return { error: "This portion is too small to record to the nearest 0.1 kcal." };
  return { values };
}
