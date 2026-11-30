import assert from "node:assert/strict";
import test from "node:test";
import { registerWorkoutTypes, memoryStorage } from "./helpers/workout-test-support.mjs";

const hooks = registerWorkoutTypes();
const { chooseExerciseAlternative, getExerciseOptions, hasLoggedSets, performedExerciseName } = await import("../src/workouts/exerciseAlternative.ts");
const { workoutSessionReducer, initialWorkoutSessionState } = await import("../src/workouts/workoutSessionReducer.ts");
const { initializeSetPerformance, toggleExercisePerformance } = await import("../src/workouts/setPerformance.ts");
const { getWorkoutProgress } = await import("../src/workouts/workoutProgress.ts");
const { decodeWorkoutSession, encodeWorkoutSession } = await import("../src/workouts/workoutMigrations.ts");
const { createWorkoutSessionStore } = await import("../src/workouts/workoutSessionStore.ts");
const { createWorkoutSessionService } = await import("../src/workouts/workoutSessionService.ts");
hooks.deregister();

const bench = () => initializeSetPerformance({ id: "bench", name: "Bench Press", sets: 2, reps: 8, weight: "135 lb",
  completed: false, instructions: "Keep feet planted.", alternative: "Push-up" });
const row = () => ({ id: "row", name: "Seated Cable Row", sets: 1, reps: 10, weight: "100 lb", completed: false });
const workout = { id: "alt-workout", title: "Alternatives", status: "current", exercises: [bench(), row()] };

function runningState(exercises = [bench(), initializeSetPerformance(row())]) {
  return workoutSessionReducer(initialWorkoutSessionState, { type: "loaded", attempt: 0, session: {
    workoutId: workout.id, exercises, timer: { status: "running", elapsedMs: 0, runningSince: 1000 } } });
}

test("options list the assigned exercise and its alternative, or nothing when none exists", () => {
  const options = getExerciseOptions(bench());
  assert.deepEqual(options.map(({ name, isAlternative }) => [name, isAlternative]), [["Bench Press", false], ["Push-up", true]]);
  assert.match(options[1].instructions, /straight line/); // From the shared exercise catalog.
  assert.deepEqual(getExerciseOptions(row()), []);
  assert.deepEqual(getExerciseOptions({ ...row(), alternative: "   " }), []);
  assert.equal(getExerciseOptions({ ...row(), alternative: "Band Row" })[1].instructions, undefined);
});

test("choosing the alternative swaps the performed name and clears that exercise's logged sets only", () => {
  const logged = toggleExercisePerformance(bench());
  assert.ok(hasLoggedSets(logged));
  const swapped = chooseExerciseAlternative(logged, true);
  assert.equal(swapped.usingAlternative, true);
  assert.equal(performedExerciseName(swapped), "Push-up");
  assert.equal(swapped.name, "Bench Press");
  assert.equal(swapped.completed, false);
  assert.ok(!hasLoggedSets(swapped));
  assert.equal(swapped.actualSets.length, 2);
  const back = chooseExerciseAlternative(swapped, false);
  assert.equal("usingAlternative" in back, false);
  assert.equal(performedExerciseName(back), "Bench Press");
  // No-ops keep identity so the reducer does not schedule a checkpoint.
  assert.equal(chooseExerciseAlternative(swapped, true), swapped);
  const plain = initializeSetPerformance(row());
  assert.equal(chooseExerciseAlternative(plain, true), plain);
});

test("the reducer accepts a choice only while the workout runs", () => {
  const action = { type: "choose-alternative", exerciseId: "bench", useAlternative: true };
  const running = runningState();
  const next = workoutSessionReducer(running, action);
  assert.equal(next.session.exercises[0].usingAlternative, true);
  assert.equal(next.session.exercises[1], running.session.exercises[1]);
  assert.equal(next.revision, running.revision + 1);
  assert.equal(workoutSessionReducer(next, action), next);
  const paused = { ...running, session: { ...running.session, timer: { status: "paused", elapsedMs: 0, runningSince: null } } };
  assert.equal(workoutSessionReducer(paused, action), paused);
});

test("completing the alternative counts as the exercise and the original is not also required", async () => {
  let state = workoutSessionReducer(runningState(), { type: "choose-alternative", exerciseId: "bench", useAlternative: true });
  state = workoutSessionReducer(state, { type: "toggle-exercise", exerciseId: "bench" });
  assert.deepEqual(getWorkoutProgress(state.session.exercises), { total: 2, completed: 1, remaining: 1, percentage: 50, isComplete: false });
  state = workoutSessionReducer(state, { type: "toggle-exercise", exerciseId: "row" });
  assert.equal(getWorkoutProgress(state.session.exercises).isComplete, true);

  const { storage } = memoryStorage();
  const service = createWorkoutSessionService(createWorkoutSessionStore(storage), () => 5000, { getClientId: () => "1" });
  const finished = await service.changeSession(workout, { ...state.session, sessionId: "attempt-1" }, "finish");
  assert.equal(finished.outcome, "completed");
  assert.equal(performedExerciseName(finished.exercises[0]), "Push-up");
  const [entry] = await service.listHistory("1");
  assert.equal(performedExerciseName(entry.session.exercises[0]), "Push-up");
});

test("checkpoints keep the choice and reject a choice without an alternative", () => {
  const session = { workoutId: workout.id, timer: { status: "paused", elapsedMs: 10, runningSince: null },
    exercises: [chooseExerciseAlternative(bench(), true)] };
  assert.equal(decodeWorkoutSession(encodeWorkoutSession(session), workout.id).data.exercises[0].usingAlternative, true);
  for (const exercise of [{ ...session.exercises[0], usingAlternative: "yes" }, { ...session.exercises[0], alternative: undefined }]) {
    assert.throws(() => decodeWorkoutSession(encodeWorkoutSession({ ...session, exercises: [exercise] }), workout.id), /could not be read/);
  }
});
