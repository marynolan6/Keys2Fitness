import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { createNutritionRepository } = await import("../src/nutrition/nutritionRepository.ts");
const { compareNutrition, diaryDateOrToday, getDailyNutrition } = await import("../src/utils/nutrition.ts");
const { draftNutritionPlan } = await import("../src/nutrition/nutritionPlan.ts");
const { demoClients, searchClientsByName } = await import("../src/clients/mockClients.ts");
const { getCoachClientCheckIns } = await import("../src/checkins/coachCheckIns.ts");
hooks.deregister();

const today = "2026-12-01", yesterday = "2026-11-30";
const meal = { id: "one", name: "Soup", serving: "2 cups", meal: "Lunch", date: today, calories: 350, protein: 15, carbs: 45, fats: 12 };
function repository() {
  const plan = { revision: 0, targets: { calories: 300, protein: null, carbs: 50, fats: 0 }, tip: "A general tip" };
  return createNutritionRepository({
    alex: { plan, entries: [meal, { ...meal, date: yesterday, id: "two", meal: "Snacks", serving: "1 cup", calories: 175, protein: 7.5, carbs: 22.5, fats: 6 }],
      savedFoods: [] },
    spencer: { plan: { ...plan, targets: { calories: 2200, protein: 125, carbs: 225, fats: 60 } }, savedFoods: [], entries: [] },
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

test("roster search selects the check-ins for that ID, including a client with no check-ins", () => {
  const [alex] = searchClientsByName(demoClients, " mOrGAn ");
  assert.equal(alex.name, "Alex Morgan");
  assert.deepEqual(getCoachClientCheckIns(alex.id).map((c) => [c.weight, c.notes]), [[160, null]]);
  const [spencer] = searchClientsByName(demoClients, "Spenc");
  assert.deepEqual(getCoachClientCheckIns(spencer.id).map((c) => c.weight), [175, 177]);
  assert.equal(searchClientsByName(demoClients, "  "), demoClients);
  assert.deepEqual(searchClientsByName(demoClients, "no match"), []);
  assert.deepEqual(getCoachClientCheckIns(searchClientsByName(demoClients, "lee")[0].id), []);
  assert.deepEqual(getCoachClientCheckIns("missing"), []);
});

test("each nutrition target round-trips independently without changing the reviewed day, tip, saved foods or other client", () => {
  const repo = repository(), before = repo.getState(), initial = before.alex;
  const expected = { ...initial.plan.targets };
  for (const [key, text, value] of [["protein", ".5", 0.5], ["carbs", "40.", 40], ["calories", "0", 0], ["fats", " ", null]]) {
    const { plan } = repo.getState().alex;
    const edit = draftNutritionPlan(plan);
    edit.targets[key] = text;
    repo.savePlan("alex", edit, plan.revision);
    expected[key] = value;
    const saved = repo.getState().alex;
    assert.deepEqual(saved.plan.targets, expected);
    assert.equal(draftNutritionPlan(saved.plan).targets[key], value === null ? "" : String(value));
    assert.equal(saved.plan.tip, initial.plan.tip);
    assert.equal(saved.entries, initial.entries);
    assert.equal(saved.savedFoods, initial.savedFoods);
    assert.equal(getDailyNutrition(saved.entries, yesterday).totals.calories, 175);
    assert.equal(repo.getState().spencer, before.spencer);
  }
});
