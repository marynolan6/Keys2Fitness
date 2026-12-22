import assert from "node:assert/strict";
import test from "node:test";
import { registerSourceTypes } from "./helpers/source-types.mjs";

const hooks = registerSourceTypes();
const { getGoalProgress } = await import("../src/goals/goal.ts");
const { buildGoal, draftFromGoal, emptyGoalDraft, goalEntries, validateGoal } = await import("../src/goals/goalForm.ts");
const { addGoal, deleteGoal, getGoals, newGoalId, updateGoal } = await import("../src/goals/goalStore.ts");
const { mockCheckIns } = await import("../src/checkins/mockCheckIns.ts");
const { addCheckIn, deleteCheckIn, getCheckIns, updateCheckIn } = await import("../src/checkins/checkInStore.ts");
const { buildWeightChart } = await import("../src/checkins/weightChart.ts");
const { activeWeightGoal, describeGoalStanding, withGoalReadings } = await import("../src/goals/goalProgress.ts");
const { liftRecords } = await import("../src/goals/liftRecords.ts");
hooks.deregister();

const today = "2026-11-25";
const draft = (fields) => ({ ...emptyGoalDraft(), targetDate: "2026-12-31", ...fields });

test("a goal needs a type, a positive numeric target and a target date that isn't in the past", () => {
  const result = validateGoal(draft({ targetValue: "150" }), today);
  assert.equal(result.ok, true);
  assert.equal(result.values.type, "weight");
  assert.equal(result.values.targetDate, "2026-12-31");
  assert.ok(Math.abs(result.values.targetValue - 150 / 2.20462) < 1e-9); // stored in kg

  for (const [targetValue, message] of [
    ["", /Enter target weight in lb/],
    ["abc", /must be a number/],
    ["1e2", /must be a number/],
    ["-150", /can't be negative/],
    ["0", /more than 0 lb/],
    ["1001", /1,000 lb or less/],
  ]) assert.match(validateGoal(draft({ targetValue }), today).errors.targetValue, message, targetValue);

  assert.match(validateGoal(draft({ targetValue: "150", targetDate: "2026-11-24" }), today).errors.targetDate, /past/);
  assert.match(validateGoal(draft({ targetValue: "150", targetDate: "12/31/2026" }), today).errors.targetDate, /YYYY-MM-DD/);
  assert.match(validateGoal(draft({ targetValue: "150", targetDate: "2027-02-29" }), today).errors.targetDate, /YYYY-MM-DD/);
  assert.equal(validateGoal(draft({ targetValue: "150", targetDate: today }), today).ok, true);
});

test("measurement goals use inches and their own limit", () => {
  const result = validateGoal(draft({ type: "waist", targetValue: "30" }), today);
  assert.ok(Math.abs(result.values.targetValue - 76.2) < 1e-9); // stored in cm
  assert.match(validateGoal(draft({ type: "arm", targetValue: "101" }), today).errors.targetValue, /Target arm must be 100 in or less/);
});

test("a new goal starts from the latest recorded value of its type", () => {
  const { values } = validateGoal(draft({ type: "waist", targetValue: "29" }), today);
  const goal = buildGoal("g", values, mockCheckIns, today);
  assert.equal(goal.title, "Waist to 29 in");
  assert.equal(goal.unit, "cm");
  assert.equal(goal.startValue, 76); // Oct 3 waist
  assert.equal(goal.startDate, "2026-10-03");
  assert.equal(goal.entries.length, goalEntries("waist", mockCheckIns).length);
  assert.equal(getGoalProgress(goal).status, "in-progress");
});

test("editing keeps the starting point unless the type changes, and round-trips the form", () => {
  const [sample] = getGoals("1");
  const editDraft = draftFromGoal(sample);
  assert.deepEqual(editDraft, { type: "weight", targetValue: "143.3003", targetDate: "2026-12-31" });

  const moved = buildGoal(sample.id, validateGoal({ ...editDraft, targetValue: "140" }, today).values, mockCheckIns, today, sample);
  assert.equal(moved.startValue, sample.startValue);
  assert.equal(moved.startDate, sample.startDate);

  const retyped = buildGoal(sample.id, validateGoal({ ...editDraft, type: "hips", targetValue: "36" }, today).values, mockCheckIns, today, sample);
  assert.equal(retyped.unit, "cm");
  assert.equal(retyped.startValue, 96);
});

test("editing only a deadline preserves the goal's exact target and title", () => {
  const precise = buildGoal("waist", validateGoal(draft({ type: "waist", targetValue: "30.25" }), today).values, mockCheckIns, today);
  assert.equal(draftFromGoal(precise).targetValue, "30.25");
  for (const goal of [getGoals("1")[0], precise]) {
    const targetDate = "2027-01-15";
    const values = validateGoal({ ...draftFromGoal(goal), targetDate }, today).values;
    assert.deepEqual(buildGoal(goal.id, values, mockCheckIns, today, goal), { ...goal, targetDate, entries: goalEntries(goal.type, mockCheckIns) });
  }
});

test("goals can be added, edited and deleted in the store", () => {
  const before = getGoals("1");
  const id = newGoalId();
  addGoal("1", buildGoal(id, validateGoal(draft({ type: "arm", targetValue: "13" }), today).values, mockCheckIns, today));
  assert.equal(getGoals("1").length, before.length + 1);

  const added = getGoals("1").find((goal) => goal.id === id);
  updateGoal("1", buildGoal(id, validateGoal(draft({ type: "arm", targetValue: "14", targetDate: "2027-01-31" }), today).values, mockCheckIns, today, added));
  assert.equal(getGoals("1").find((goal) => goal.id === id).targetDate, "2027-01-31");

  deleteGoal("1", id);
  assert.deepEqual(getGoals("1").map((goal) => goal.id), before.map((goal) => goal.id));
  deleteGoal("1", "missing");
  assert.equal(getGoals("1").length, before.length);
});

test("a goal type with nothing recorded yet starts in the no-data state", () => {
  const { values } = validateGoal(draft({ type: "arm", targetValue: "13" }), today);
  const goal = buildGoal("g", values, [], today);
  assert.equal(goal.startDate, today);
  assert.equal(getGoalProgress(goal).status, "no-data");
});

const checkIn = (date, weightKg, measurements) => ({ id: date, date, weightKg, ...(measurements && { measurements }) });
const lbToKg = (lb) => lb / 2.20462;

test("progress uses the latest check-in that recorded the goal's type, not one that skipped it", () => {
  const goal = buildGoal("w", validateGoal(draft({ type: "waist", targetValue: "29" }), "2026-09-01").values, [], "2026-09-01");
  const checkIns = [
    checkIn("2026-09-01", 72, { waistCm: 30 * 2.54 }),
    checkIn("2026-09-20", 71, { waistCm: 29.5 * 2.54 }),
    checkIn("2026-10-01", 70), // newest check-in, but no waist recorded
  ];
  const standing = describeGoalStanding(withGoalReadings(goal, checkIns), "2026-10-02");
  assert.equal(standing.progress.asOf, "2026-09-20");
  assert.equal(standing.progress.startValue, 30 * 2.54); // first waist since the goal was set
  assert.equal(standing.progress.percent, 50);
  assert.equal(standing.headline, "0.5 in to go");
  assert.equal(standing.detail, "50% of the way · latest check-in Sep 20");
  assert.equal(standing.deadline, "90 days left until Dec 31, 2026");
});

test("a goal set before any data waits for its first check-in instead of showing as reached", () => {
  const goal = buildGoal("a", validateGoal(draft({ type: "arm", targetValue: "13" }), today).values, [], today);
  assert.equal(goal.startValue, null);

  const none = describeGoalStanding(withGoalReadings(goal, [checkIn("2026-11-26", 70)]), today);
  assert.equal(none.progress.status, "no-data");
  assert.equal(none.headline, "No arm measurement recorded yet");
  assert.equal(none.detail, "Progress will show after a check-in that includes your arm measurement.");
  assert.equal(none.deadline, "36 days left until Dec 31, 2026");

  const first = describeGoalStanding(withGoalReadings(goal, [checkIn("2026-11-26", 70, { armCm: 12 * 2.54 })]), today);
  assert.equal(first.progress.status, "in-progress");
  assert.equal(first.progress.percent, 0);
  assert.equal(first.headline, "1 in to go");
});

test("moving away from the target, reaching it, and a passed target date all read clearly", () => {
  const goal = buildGoal("w", validateGoal(draft({ targetValue: "150" }), "2026-09-01").values, [checkIn("2026-09-01", lbToKg(160))], "2026-09-01");

  const away = describeGoalStanding(withGoalReadings(goal, [checkIn("2026-09-01", lbToKg(160)), checkIn("2026-09-10", lbToKg(162))]), "2027-01-05");
  assert.equal(away.headline, "12 lb to go");
  assert.equal(away.detail, "Up 2 lb since you started · latest check-in Sep 10");
  assert.equal(away.deadline, "Target date passed (Dec 31, 2026)");

  const reached = describeGoalStanding(withGoalReadings(goal, [checkIn("2026-09-01", lbToKg(160)), checkIn("2026-10-01", lbToKg(149))]), "2026-10-02");
  assert.equal(reached.progress.status, "achieved");
  assert.equal(reached.headline, "Goal reached on Oct 1");
  assert.equal(reached.deadline, undefined);
});

test("the chart marks the first weight goal whose target date hasn't passed", () => {
  const weight = (id, targetDate) => ({ ...getGoals("1")[0], id, type: "weight", targetDate });
  const waist = { ...getGoals("1")[0], id: "w", type: "waist", targetDate: "2027-01-01" };
  assert.equal(activeWeightGoal([waist, weight("old", "2026-11-24"), weight("next", "2026-11-25"), weight("later", "2027-01-01")], today).id, "next");
  assert.equal(activeWeightGoal([waist, weight("old", "2026-11-24")], today), undefined);
  assert.equal(activeWeightGoal([], today), undefined);
});

test("backfilled readings before the start cannot set a baseline or a date reached", () => {
  const { values } = validateGoal(draft({ targetValue: "150" }), today);
  const old = checkIn("2026-11-01", lbToKg(145));
  const first = checkIn(today, lbToKg(160));
  const hit = checkIn("2026-11-26", lbToKg(149));
  const waiting = buildGoal("g", values, [], today);
  const progress = (goal, readings) => getGoalProgress(withGoalReadings(goal, readings));
  assert.equal(progress(waiting, [old]).status, "no-data");
  assert.equal(progress(waiting, [old, first, hit]).startValue, first.weightKg);
  assert.equal(progress(buildGoal("g", values, [old, first], today), [old, first, hit]).achievedOn, hit.date);
});

test("same-day Progress additions, edits and deletions agree with the chart and the latest applicable goal reading", () => {
  const weight = getGoals("1")[0];
  const waistValues = validateGoal(draft({ type: "waist", targetValue: "28" }), today).values;
  const waist = buildGoal("waist", waistValues, getCheckIns("1"), today);
  const current = (goal) => getGoalProgress(withGoalReadings(goal, getCheckIns("1"))).currentValue;
  const chartLatest = () => buildWeightChart(getCheckIns("1"), 30, today).points.at(-1).weightKg;
  const before = getCheckIns("1");
  try {
    addCheckIn("1", { date: today, weightKg: 68, measurements: { waistCm: 74 } });
    addCheckIn("1", { date: today, weightKg: 67, measurements: { waistCm: 73 } });
    const second = getCheckIns("1").at(-1);
    assert.equal(current(weight), 67);
    assert.equal(current(weight), chartLatest());
    assert.equal(current(waist), 73);
    assert.equal(buildGoal("new", waistValues, getCheckIns("1"), today).startValue, 73);
    updateCheckIn("1", { ...second, weightKg: 66, measurements: {} });
    assert.equal(current(weight), 66);
    assert.equal(current(weight), chartLatest());
    assert.equal(current(waist), 74);
    deleteCheckIn("1", second.id);
    assert.equal(current(weight), 68);
    assert.equal(current(weight), chartLatest());
  } finally {
    for (const entry of getCheckIns("1").slice(before.length)) deleteCheckIn("1", entry.id);
  }
  assert.deepEqual(getCheckIns("1"), before);
  assert.equal(current(waist), waist.startValue);
});

test("moving below a target that matched the starting weight doesn't show a full progress bar", () => {
  const { values } = validateGoal(draft({ targetValue: "150" }), today);
  const first = checkIn(today, values.targetValue);
  const goal = buildGoal("g", values, [first], today);
  assert.equal(getGoalProgress(goal).status, "achieved");
  const away = getGoalProgress(withGoalReadings(goal, [first, checkIn("2026-11-26", lbToKg(148))]));
  assert.equal(away.status, "in-progress");
  assert.equal(away.percent, 0);
});

const set = (actualWeightLb, actualReps = "5", completed = true) => ({ actualWeightLb, actualReps, completed });
const bench = (actualSets, extra) => ({ name: "Bench Press", weight: "225 lb", reps: 8, completed: false, actualSets, ...extra });
const ended = (date, exercises, clientId = "1", status = "ended") => ({ clientId, session: {
  finishedAt: new Date(`${date}T12:00:00`).getTime(), timer: { status }, outcome: "ended-early", exercises,
} });
const pr = (fields = {}) => draft({ type: "lift-pr", lift: "Bench Press", targetValue: "150", ...fields });

test("PRs count only the performed lift and confirmed weighted reps in the client's finished workouts", () => {
  const history = [
    ended(today, [bench([set("135"), set("180", "5", false), set("190", "0"), set("185", ""), set("")]),
      bench([set("95")], { alternative: " Shoulder Press ", usingAlternative: true }),
      bench(undefined, { name: "Back Squat", completed: true }), bench([set("0")], { name: "Push-up" })]),
    ended(today, [bench([set("205")])], "2"), ended(today, [bench([set("210")])], "1", "paused"),
  ];
  assert.deepEqual([...liftRecords(history, "1")], [["bench-press", [{ date: today, value: 135 }]], ["shoulder-press", [{ date: today, value: 95 }]]]);
  assert.equal(liftRecords(history, "2").get("bench-press")[0].value, 205);
  assert.equal(liftRecords(history, null).size, 0);
});

test("PR creation requires a sample lift, loaded history and a target above the known best in pounds", () => {
  const records = liftRecords([ended(today, [bench([set("135")])])], "1");
  for (const lift of [undefined, "Custom", "Plank"]) assert.match(validateGoal(pr({ lift }), today, records).errors.lift, /Choose a lift/);
  assert.match(validateGoal(pr(), today).errors.lift, /history/);
  for (const targetValue of ["0", "-1", "x", "100", "135"]) assert.ok(validateGoal(pr({ targetValue }), today, records).errors.targetValue);
  assert.ok(validateGoal(pr({ targetDate: "2026-02-30" }), today, records).errors.targetDate);
  const values = validateGoal(pr(), today, records).values;
  const goal = buildGoal("pr", values, mockCheckIns, today, undefined, records);
  assert.deepEqual([goal.title, goal.unit, goal.startValue, goal.targetValue], ["Bench Press PR: 150 lb", "lb", 135, 150]);
  assert.deepEqual(draftFromGoal(goal), pr());
  assert.equal(activeWeightGoal([goal], today), undefined);
  assert.equal(activeWeightGoal([goal, getGoals("1")[0]], today).type, "weight");
});

test("a lighter workout never erases a PR, and the date reached is the first qualifying set", () => {
  const initial = [ended("2026-11-10", [bench([set("120")])]), ended(today, [bench([set("115")])])];
  const records = liftRecords(initial, "1");
  const goal = buildGoal("pr", validateGoal(pr(), today, records).values, [], today, undefined, records);
  assert.deepEqual([goal.startValue, goal.startDate], [120, "2026-11-10"]);
  const progress = (...later) => getGoalProgress(withGoalReadings(goal, [], liftRecords([...later, ...initial], "1")));
  assert.equal(progress(ended("2026-11-26", [bench([set("135")])])).percent, 50);
  const close = progress(ended("2026-11-26", [bench([set("149.9")])]));
  assert.deepEqual([close.status, close.percent], ["in-progress", 99]);
  const reached = progress(ended("2026-11-26", [bench([set("150")])]), ended("2026-11-27", [bench([set("155")])]),
    ended("2026-11-28", [bench([set("155")])]), ended("2026-11-29", [bench([set("140")])]));
  assert.deepEqual([reached.percent, reached.currentValue, reached.asOf, reached.achievedOn], [100, 155, "2026-11-27", "2026-11-26"]);
});

test("an empty PR waits for a confirmed set; deadline edits preserve its baseline and changing lifts resets it", () => {
  const empty = liftRecords([], "1");
  const goal = buildGoal("pr", validateGoal(pr(), today, empty).values, mockCheckIns, today, undefined, empty);
  assert.equal(goal.startValue, null);
  assert.match(describeGoalStanding(goal, today).headline, /No Bench Press PR/);
  const records = liftRecords([ended("2026-11-26", [bench([set("160")]), bench([set("95")], { name: "Shoulder Press" })])], "1");
  assert.equal(getGoalProgress(withGoalReadings(goal, [], records)).percent, 100);
  const edit = (updates) => buildGoal(goal.id, validateGoal(pr(updates), today, records, goal).values, [], today, goal, records);
  assert.equal(edit({ targetDate: "2027-01-12" }).startValue, null);
  assert.equal(edit({ targetValue: "180" }).startDate, today);
  assert.match(validateGoal(pr({ targetValue: "155" }), today, records, goal).errors.targetValue, /higher/);
  const switched = edit({ lift: "Shoulder Press" });
  assert.deepEqual([switched.startValue, switched.startDate, switched.lift], [95, "2026-11-26", "Shoulder Press"]);
});

test("adding, editing, or deleting one client's goal cannot change another client's copy", () => {
  const first = getGoals("1");
  const own = { ...first[0], title: "My copy" }; // Deliberately share an ID across owners.
  addGoal("2", own);
  try {
    updateGoal("2", { ...own, title: "New title" });
    assert.equal(getGoals("2")[0].title, "New title");
    assert.equal(getGoals(null).length, 0);
  } finally { deleteGoal("2", own.id); }
  assert.equal(getGoals("1"), first);
  assert.equal(getGoals("2").length, 0);
});
