import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { createNutritionRepository } = await import("../src/nutrition/nutritionRepository.ts");
const { compareNutrition, diaryDateOrToday, getDailyNutrition } = await import("../src/utils/nutrition.ts");
hooks.deregister();

const today = "2026-12-01", yesterday = "2026-11-30";
const meal = { id: "one", name: "Soup", serving: "2 cups", meal: "Lunch", date: today, calories: 350, protein: 15, carbs: 45, fats: 12 };
function repository() {
  const plan = { revision: 0, targets: { calories: 300, protein: null, carbs: 50, fats: 0 }, tip: "A general tip" };
  return createNutritionRepository({
    alex: { plan, entries: [meal, { ...meal, date: yesterday, id: "two", meal: "Snacks", serving: "1 cup", calories: 175, protein: 7.5, carbs: 22.5, fats: 6 }],
      favorites: [] },
    spencer: { plan: { ...plan, targets: { calories: 2200, protein: 125, carbs: 225, fats: 60 } }, favorites: [], entries: [] },
  });
}

test("reviewing a client/day reads real portions, four meal groups and the same goal comparison as the client", () => {
  const repo = repository(), before = repo.getState();
  const a = getDailyNutrition(before.alex.entries, today), b = getDailyNutrition(before.spencer.entries, today), past = getDailyNutrition(before.alex.entries, yesterday);
  const { targets } = before.alex.plan;
  assert.deepEqual(a.byMeal, { Breakfast: [], Lunch: [meal], Dinner: [], Snacks: [] });
  assert.deepEqual(a.totals, { calories: 350, protein: 15, carbs: 45, fats: 12 });
  assert.equal(compareNutrition(a.totals.calories, targets.calories).remaining, -50);
  assert.equal(compareNutrition(a.totals.protein, targets.protein).status, "unassigned");
  assert.deepEqual(compareNutrition(a.totals.fats, targets.fats), { status: "zero-target", percent: null, remaining: -12 });
  assert.deepEqual(past.totals, { calories: 175, protein: 7.5, carbs: 22.5, fats: 6 });
  assert.deepEqual(past.mealCalories, { Breakfast: 0, Lunch: 0, Dinner: 0, Snacks: 175 });
  assert.equal(b.count, 0); assert.deepEqual(b.totals, { calories: 0, protein: 0, carbs: 0, fats: 0 });
  assert.equal(compareNutrition(b.totals.calories, before.spencer.plan.targets.calories).remaining, 2200);
  assert.equal(repo.getState(), before);
});

test("client preview opens the reviewed local day and falls back to today for a missing, malformed or future date", () => {
  assert.equal(diaryDateOrToday(yesterday, today), yesterday);
  for (const input of [undefined, "", [yesterday], "2026-02-30", "12/1/2026", "2026-12-02"]) assert.equal(diaryDateOrToday(input, today), today);
});
