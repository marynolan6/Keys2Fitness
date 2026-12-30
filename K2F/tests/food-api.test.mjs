import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// The app uses extensionless TypeScript imports; resolve them in Node's test runner.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code === "ERR_MODULE_NOT_FOUND" && /^\.{1,2}\//.test(specifier)) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});

process.env.EXPO_PUBLIC_FOOD_API_URL = "http://localhost:3001";
const { searchUsdaFoods } = await import("../src/nutrition/foodApi.ts");
const { catalogPortion } = await import("../src/nutrition/foodCatalog.ts");
const { recentFoods } = await import("../src/nutrition/recentFoods.ts");

// Synthetic food data; tests never call USDA or use an API key.
const food = {
  id: "usda-123",
  name: "Test food",
  measures: [{ unit: "g", amount: 100 }],
  reference: { calories: 100, protein: 4, carbs: 20, fats: 1 },
};

test("search and portion editing preserve USDA references in recent foods", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "http://localhost:3001/foods/search?query=test%20food%20%26%20item");
    return Response.json([food]);
  });
  const [result] = await searchUsdaFoods(" test food & item ");
  assert.equal(result.serving, "100 g");
  assert.equal(result.calories, 100);
  const portion = catalogPortion(result.catalogPortion.referenceFood, "150", "g");
  assert.deepEqual(
    [portion.values.calories, portion.values.protein, portion.values.carbs, portion.values.fats],
    [150, 6, 30, 1.5],
  );
  assert.equal(portion.values.serving, "150 g");
  const [recent] = recentFoods([{ ...portion.values, id: "entry", date: "2026-12-28", meal: "Breakfast" }]);
  const restored = JSON.parse(JSON.stringify(recent));
  const smaller = catalogPortion(restored.catalogPortion.referenceFood, "50", "g");
  assert.equal(smaller.values.calories, 50);
});

test("rejects incomplete or failed responses instead of inventing nutrition values", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json([{ ...food, reference: { calories: 100, carbs: 20, fats: 1 } }]));
  await assert.rejects(searchUsdaFoods("test"), /Invalid food search response/);
  request.mock.mockImplementation(async () => Response.json({}, { status: 502 }));
  await assert.rejects(searchUsdaFoods("test"), /Food search is unavailable/);
  await assert.rejects(searchUsdaFoods("x"), /Invalid search query/);
});
