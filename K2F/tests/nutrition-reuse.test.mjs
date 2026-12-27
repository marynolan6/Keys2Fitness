import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { catalogPortion, foodCatalog, sampleServings } = await import("../src/nutrition/foodCatalog.ts");
const { createNutritionRepository } = await import("../src/nutrition/nutritionRepository.ts");
const { foodKey, recentFoods } = await import("../src/nutrition/recentFoods.ts");
const { getDailyNutrition } = await import("../src/utils/nutrition.ts");
hooks.deregister();

const today = "2026-11-30", yesterday = "2026-11-29";
const soup = { name: "Bean soup", serving: "1 cup", calories: 130, protein: 8, carbs: 20, fats: 2 };
const oats = foodCatalog.find((item) => item.id === "oats");
const oatsPortion = (quantity, unit) => catalogPortion(oats, quantity, unit).values;
const row = (food, id, date = today, meal = "Lunch") => ({ ...food, id, date, meal });
function repository(entries = []) {
  const plan = { revision: 0, targets: { calories: 2000, protein: 125, carbs: 220, fats: 60 }, tip: "" };
  return createNutritionRepository({ a: { plan, entries, savedFoods: [] }, b: { plan, entries: [], savedFoods: [] } });
}

test("saving and removing a serving are idempotent and leave the diary and other servings intact", () => {
  const repo = repository([row(soup, "lunch")]);
  const before = repo.getState();
  const other = { ...soup, serving: "2 cups", calories: 260 };
  repo.changeSavedFood("a", soup, "save");
  repo.changeSavedFood("a", other, "save");
  repo.changeSavedFood("a", soup, "save");
  assert.deepEqual(repo.getState().a.savedFoods, [other, soup]);
  repo.changeSavedFood("a", soup, "remove");
  const after = repo.getState();
  repo.changeSavedFood("a", soup, "remove");
  assert.equal(repo.getState(), after);
  assert.deepEqual(after.a.savedFoods, [other]);
  assert.equal(after.a.entries, before.a.entries);
  assert.equal(after.b, before.b);
});

test("recents use the latest logged portion, keep same-name recipes distinct, and carry no diary identity", () => {
  const different = { ...soup, protein: 6, carbs: 22 };
  const renamed = { ...soup, name: " BEAN  soup ", serving: "1 Cup" };
  const manualOats = { ...soup, name: oats.name };
  const entries = [soup, oatsPortion(".5", "cup"), different, manualOats, renamed, oatsPortion("12", "tbsp")]
    .map((food, i) => row(food, String(i), i === 5 ? yesterday : today));
  assert.deepEqual(recentFoods(entries), [oatsPortion("12", "tbsp"), renamed, manualOats, different]);
  assert.notEqual(foodKey({ ...soup, serving: "1 bowl" }), foodKey(soup));
  assert.deepEqual(recentFoods([]), []);
  assert.deepEqual(sampleServings, foodCatalog.map((food) => catalogPortion(food, String(food.measures[0].amount), food.measures[0].unit).values));
});

test("only the last ten distinct foods appear in Recent; saved servings survive source edits and deletion", () => {
  const old = row(oatsPortion("12", "tbsp"), "old", yesterday);
  const repo = repository([old]);
  const before = repo.getState();
  repo.changeSavedFood("a", old, "save");
  const saved = repo.getState();
  assert.deepEqual(saved.a.savedFoods, [oatsPortion("12", "tbsp")]);
  assert.notEqual(saved.a.savedFoods[0].catalogPortion, old.catalogPortion);
  assert.equal(saved.a.entries, before.a.entries);
  assert.equal(saved.a.plan, before.a.plan);
  repo.changeSavedFood("a", old, "save");
  assert.equal(repo.getState(), saved);
  repo.saveEntry("a", row(oatsPortion("4", "tbsp"), "old", yesterday), true);
  const otherFoods = Array.from({ length: 11 }, (_, i) => row({ ...soup, name: `Food ${i}` }, `food-${i}`));
  otherFoods.forEach(entry => repo.saveEntry("a", entry));
  assert.deepEqual(recentFoods(repo.getState().a.entries).map((food) => food.name), otherFoods.slice(1).reverse().map((food) => food.name));
  repo.removeEntry("a", "old");
  assert.deepEqual(repo.getState().a.savedFoods, [oatsPortion("12", "tbsp")]);
  repo.changeSavedFood("a", old, "remove");
  assert.deepEqual(repo.getState().a.savedFoods, []);
  assert.equal(repo.getState().a.entries.length, 11);
  assert.equal(repo.getState().b, before.b);
  assert.throws(() => repo.changeSavedFood("missing", soup, "save"), /unavailable/);
});

test("repeating, editing, moving and deleting reconcile all macros and meal subtotals without editing yesterday", () => {
  const repo = repository([row(soup, "source", yesterday, "Dinner"), row(oatsPortion(".5", "cup"), "oats", yesterday)]);
  const old = getDailyNutrition(repo.getState().a.entries, yesterday);
  const day = () => getDailyNutrition(repo.getState().a.entries, today);
  const save = (entry, edit = false) => repo.saveEntry("a", entry, edit);
  const [sample, manual] = recentFoods(repo.getState().a.entries);
  repo.changeSavedFood("a", manual, "save");
  const repeat = row(repo.getState().a.savedFoods[0], "repeat-manual", today, "Breakfast");
  save(repeat); save(repeat);
  assert.equal(day().count, 1);
  assert.deepEqual(day().mealCalories, { Breakfast: 130, Lunch: 0, Dinner: 0, Snacks: 0 });
  const adjusted = catalogPortion(oats, "0.75", sample.catalogPortion.unit).values;
  assert.equal(day().count, 1); // Previewing a portion makes no diary write.
  save(row(adjusted, "repeat-oats"));
  assert.deepEqual(day().totals, { calories: 355, protein: 15.5, carbs: 60.5, fats: 6.5 });
  assert.deepEqual(day().mealCalories, { Breakfast: 130, Lunch: 225, Dinner: 0, Snacks: 0 });
  save(row(oatsPortion("4", "tbsp"), "repeat-oats"), true);
  const edited = day();
  assert.deepEqual(edited.totals, { calories: 205, protein: 10.5, carbs: 33.5, fats: 3.5 });
  save({ ...edited.byMeal.Lunch[0], meal: "Snacks" }, true);
  assert.equal(day().count, 2);
  assert.deepEqual(day().mealCalories, { Breakfast: 130, Lunch: 0, Dinner: 0, Snacks: 75 });
  assert.deepEqual(day().totals, edited.totals);
  repo.removeEntry("a", "repeat-manual");
  assert.deepEqual(day().mealCalories, { Breakfast: 0, Lunch: 0, Dinner: 0, Snacks: 75 });
  assert.deepEqual(day().totals, { calories: 75, protein: 2.5, carbs: 13.5, fats: 1.5 });
  assert.deepEqual(getDailyNutrition(repo.getState().a.entries, yesterday), old);
  assert.deepEqual(repo.getState().a.savedFoods, [soup]);
  assert.deepEqual(repo.getState().b.savedFoods, []);
  assert.deepEqual(recentFoods(repo.getState().b.entries), []);
});

test("logging and saving a new portion publish together and update the existing saved serving", () => {
  const repo = repository();
  const food = row(oatsPortion("4", "tbsp"), "lunch");
  let updates = 0;
  repo.subscribe(() => { updates++; });
  repo.saveEntry("a", food, false, true);
  repo.saveEntry("a", food, false, true);
  assert.equal(updates, 1);
  assert.deepEqual(repo.getState().a.savedFoods, [oatsPortion("4", "tbsp")]);
  repo.saveEntry("a", row(oatsPortion("8", "tbsp"), "snack", today, "Snacks"), false, true);
  assert.equal(updates, 2);
  assert.deepEqual(repo.getState().a.savedFoods, [oatsPortion("8", "tbsp")]);
  repo.changeSavedFood("a", food, "remove");
  assert.equal(repo.getState().a.savedFoods.length, 0);
  assert.equal(getDailyNutrition(repo.getState().a.entries, today).totals.calories, 225);
  assert.deepEqual(repo.getState().b.entries, []);
  repo.saveEntry("b", row(soup, "dinner"), false, false);
  assert.deepEqual(repo.getState().b.savedFoods, []);
});
