import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { catalogPortion, foodCatalog, searchFoods } = await import("../src/nutrition/foodCatalog.ts");
const { getDailyNutrition, saveFoodEntry } = await import("../src/utils/nutrition.ts");
const { createNutritionRepository } = await import("../src/nutrition/nutritionRepository.ts");
hooks.deregister();

const oats = foodCatalog.find((food) => food.id === "oats");
const totals = ({ calories, protein, carbs, fats }) => ({ calories, protein, carbs, fats });

test("name search tolerates case, whitespace, multiple matches and an empty catalog", () => {
  assert.deepEqual(searchFoods("  YOGURT  greek ", foodCatalog).map((food) => food.id), ["yogurt"]);
  assert.ok(searchFoods("cooked", foodCatalog).length > 1);
  assert.deepEqual(searchFoods("", foodCatalog), foodCatalog);
  assert.deepEqual(searchFoods("unlisted food", foodCatalog), []);
  assert.deepEqual(searchFoods("", []), []);
});

test("equivalent portions in listed units have identical nutrients; scaling always uses the reference", () => {
  const original = structuredClone(foodCatalog);
  for (const food of foodCatalog) {
    for (const { amount, unit } of food.measures) {
      assert.deepEqual(totals(catalogPortion(food, String(amount), unit).values), food.reference);
    }
  }
  const cup = catalogPortion(oats, " 0.75 ", "cup").values;
  assert.deepEqual(totals(cup), { calories: 225, protein: 7.5, carbs: 40.5, fats: 4.5 });
  assert.deepEqual(totals(catalogPortion(oats, "12", "tbsp").values), totals(cup));
  const fraction = catalogPortion(oats, ".125", "cup").values;
  assert.deepEqual(totals(fraction), { calories: 37.5, protein: 1.3, carbs: 6.8, fats: 0.8 });
  assert.deepEqual(cup.catalogPortion, { foodId: "oats", quantity: 0.75, unit: "cup" });
  assert.deepEqual(foodCatalog, original);
});

test("unusable quantities and unsupported units never yield a loggable entry", () => {
  for (const raw of ["", "   ", "0", "-1", "apple", "1.2.3", "½", "1e2", "Infinity", "NaN", "0x10", "51", ".000001"]) {
    const result = catalogPortion(oats, raw, "cup");
    assert.ok(result.error, raw); assert.equal(result.values, undefined);
  }
  assert.match(catalogPortion(oats, "1", "liter").error, /unit/);
});

test("one explicit add logs the previewed portion once; edits, cancellation and deletion preserve other days and clients", () => {
  const date = "2026-11-30", yesterday = "2026-11-29";
  const existing = { id: "manual", meal: "Dinner", date, name: "Soup", serving: "1 bowl", calories: 100, protein: 5, carbs: 18, fats: 1 };
  const plan = { revision: 0, tip: "", targets: { calories: 2200, protein: 100, carbs: 245, fats: 80 } };
  const repo = createNutritionRepository({ a: { plan, favorites: [], entries: [existing, { ...existing, id: "other-day", date: yesterday }] },
    b: { plan, entries: [], favorites: [] } });
  let notifications = 0; repo.subscribe(() => notifications++);
  const daily = () => getDailyNutrition(repo.getState().a.entries, date);
  const preview = (qty, unit) => ({ ...catalogPortion(oats, qty, unit).values, id: "one-add", date, meal: "Lunch" });
  const save = (row, editing) => repo.updateFood("a", (entries) => saveFoodEntry(entries, row, editing));
  const entry = preview(".75", "cup");
  preview("8", "tbsp"); // Selecting another unit or abandoning the preview makes no write.
  assert.equal(notifications, 0); assert.equal(daily().count, 1);
  save(entry, false); save(entry, false);
  assert.deepEqual(daily().byMeal.Lunch, [entry]); assert.equal(daily().totals.calories, 325);
  save({ ...preview("4", "tbsp"), meal: "Snacks" }, true);
  assert.equal(daily().count, 2); assert.equal(daily().byMeal.Lunch.length, 0);
  assert.equal(daily().byMeal.Snacks[0].serving, "4 tbsp"); assert.equal(daily().totals.calories, 175);
  repo.updateFood("a", (entries) => entries.filter((e) => e.id !== entry.id));
  assert.deepEqual(daily().byMeal.Dinner, [existing]); assert.deepEqual(daily().totals, totals(existing));
  assert.equal(getDailyNutrition(repo.getState().a.entries, yesterday).count, 1); assert.deepEqual(repo.getState().b.entries, []);
});
