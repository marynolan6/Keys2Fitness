import { defaultServing, type CatalogFood } from "./foodCatalog";
import { nutrients, type FoodValues } from "../utils/nutrition";

// Expo includes this public URL in the app bundle. The USDA key stays on the server.
const baseUrl = process.env.EXPO_PUBLIC_FOOD_API_URL;
export const foodSearchEnabled = Boolean(baseUrl);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUsdaFood(value: unknown): value is CatalogFood {
  if (!isRecord(value)) return false;
  const { id, name, measures, reference } = value;
  return typeof id === "string" && /^usda-\d+$/.test(id) &&
    typeof name === "string" && !!name.trim() &&
    Array.isArray(measures) && measures.length === 1 &&
    measures[0]?.unit === "g" && measures[0]?.amount === 100 &&
    isRecord(reference) && nutrients.every((key) => {
      const amount = reference[key];
      return typeof amount === "number" && Number.isFinite(amount) && amount >= 0;
    });
}

export async function searchUsdaFoods(query: string, signal?: AbortSignal): Promise<FoodValues[]> {
  if (!baseUrl) throw new Error("Food search is not configured.");
  const text = query.trim();
  if (text.length < 2 || text.length > 100) throw new Error("Invalid search query.");

  // Validate the backend response before creating editable food entries.
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/foods/search?query=${encodeURIComponent(text)}`, { signal });
  if (!response.ok) throw new Error("Food search is unavailable.");
  const foods: unknown = await response.json();
  if (!Array.isArray(foods) || !foods.every(isUsdaFood)) throw new Error("Invalid food search response.");
  return foods.map(defaultServing);
}
