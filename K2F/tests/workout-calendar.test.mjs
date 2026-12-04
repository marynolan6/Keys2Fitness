import assert from "node:assert/strict";
import test from "node:test";
import { registerWorkoutTypes, libraryData, memoryStorage, workoutDraft } from "./helpers/workout-test-support.mjs";

const hooks = registerWorkoutTypes();
const { calendarDateLabel, calendarMonthLabel, monthStart, shiftCalendarMonth, shiftCalendarDay, localDateString } = await import("../src/utils/calendarDate.ts");
const { calendarGroups, scheduleStatus, workoutMonth } = await import("../src/workouts/workoutCalendar.ts");
const { createWorkoutLibraryRepository, workoutLibraryKey } = await import("../src/workouts/workoutLibraryRepository.ts");
const { createWorkoutLibraryService } = await import("../src/workouts/workoutLibraryService.ts");
const { assignmentTarget, draftFromAssignment } = await import("../src/workouts/workoutLibraryModel.ts");
const { scopeWorkoutLibrary } = await import("../src/workouts/workoutLibraryBrowse.ts");
const { clientHomeWorkouts, resolveClientWorkout, resolveWorkoutById } = await import("../src/workouts/workoutAssignmentLookup.ts");
const { getWorkoutCardLabels } = await import("../src/workouts/workoutSessionModel.ts");
const { decodeWorkoutLibrary } = await import("../src/workouts/workoutMigrations.ts");
const { createWorkoutSessionStore, workoutSessionPrefix } = await import("../src/workouts/workoutSessionStore.ts");
const { createWorkoutSessionService } = await import("../src/workouts/workoutSessionService.ts");
const { chooseExerciseAlternative, performedExerciseName } = await import("../src/workouts/exerciseAlternative.ts");
const { toggleExercisePerformance } = await import("../src/workouts/setPerformance.ts");
hooks.deregister();

const today = "2026-12-31", tomorrow = "2027-01-01";
function fixture() {
  const memory = memoryStorage();
  const open = (seed = libraryData()) => createWorkoutLibraryRepository(memory.storage, seed);
  const repo = open(); let seq = 0;
  const service = createWorkoutLibraryService(repo, { clients: { async listClientIds() { return ["1", "2"]; } },
    makeId: (prefix) => `${prefix}-${++seq}`, now: () => "2026-11-15T10:00:00Z", getAuthorName: () => "Coach" });
  return { ...memory, open, repo, service };
}

test("day navigation and date labels retain the civil day across leap years, year boundaries and DST", () => {
  for (const [start, end] of [[today, tomorrow], ["2028-02-28", "2028-02-29"], ["2028-02-29", "2028-03-01"],
    ["2026-03-08", "2026-03-09"], ["2026-11-01", "2026-11-02"]]) {
    assert.equal(shiftCalendarDay(start, 1), end); assert.equal(shiftCalendarDay(end, -1), start);
  }
  assert.equal(calendarDateLabel(tomorrow), "Fri, Jan 1, 2027");
  assert.equal(localDateString(new Date(2026, 11, 31, 23, 59)), today);
});

test("both calendars group the same assigned copies by scheduled day; the client can open only their own", async () => {
  const { repo, service } = fixture();
  const { templateId, assignments: [a, b] } = await service.saveWorkout({ draft: workoutDraft(), reusable: true, clientIds: ["1", "2"], scheduledDate: tomorrow });
  const [earlier] = await service.assignTemplate({ templateId, clientIds: ["2"], scheduledDate: today });
  const [past] = await service.assignTemplate({ templateId, clientIds: ["2"], scheduledDate: "2026-12-30" });
  const [undated] = await service.assignTemplate({ templateId, clientIds: ["1"] });
  const data = repo.getState().data;
  const groups = (view, clientId) => calendarGroups(scopeWorkoutLibrary(data, clientId).assignments, view, today)
    .map(([day, items]) => [day, items.map((item) => item.id)]);
  assert.deepEqual(groups({ kind: "upcoming" }), [[today, [earlier.id]], [tomorrow, [a.id, b.id]]]);
  assert.deepEqual(groups({ kind: "upcoming" }, "2"), [[today, [earlier.id]], [tomorrow, [b.id]]]);
  assert.deepEqual(groups({ kind: "day", day: "2026-12-30" }, "2"), [["2026-12-30", [past.id]]]);
  assert.deepEqual(groups({ kind: "unscheduled" }, "1"), [["", [undated.id]]]);
  assert.deepEqual(groups({ kind: "day", day: "2027-01-02" }), []);
  assert.equal(resolveWorkoutById(data, a.id, "2"), undefined);
  assert.equal(resolveWorkoutById(data, b.id, "2").id, b.id);
  assert.equal(Object.hasOwn(await repo.findTemplate(templateId), "scheduledDate"), false);
});

test("rescheduling, clearing, editing and removing a repeated copy do not change its template or another assignment", async () => {
  const { repo, service, open } = fixture();
  const { templateId, assignments: [first, foreign] } = await service.saveWorkout({ draft: workoutDraft(), reusable: true, clientIds: ["1", "2"], scheduledDate: today });
  const [repeat] = await service.assignTemplate({ templateId, clientIds: ["1"], scheduledDate: today });
  const originalTemplate = structuredClone(await repo.findTemplate(templateId));
  await service.setAssignmentDate(assignmentTarget(first), tomorrow);
  const rescheduled = await open().findAssignment(first.id);
  assert.deepEqual(rescheduled, { ...first, revision: 1, workout: { ...first.workout, scheduledDate: tomorrow } });
  assert.deepEqual(await repo.findAssignment(foreign.id), foreign); assert.deepEqual(await repo.findAssignment(repeat.id), repeat);
  const draft = draftFromAssignment(rescheduled); assert.equal(draft.scheduledDate, tomorrow);
  await service.updateAssignment(assignmentTarget(rescheduled), { ...draft, title: "Edited on calendar day" });
  const edited = await repo.findAssignment(first.id); assert.equal(edited.workout.scheduledDate, tomorrow);
  await service.setAssignmentDate(assignmentTarget(edited), undefined);
  const cleared = await open().findAssignment(first.id); assert.equal(cleared.workout.scheduledDate, undefined);
  assert.equal((await repo.listAssignments()).length, 3);
  await service.removeAssignment(assignmentTarget(cleared));
  assert.deepEqual(await open().listAssignments(), [repeat, foreign]);
  assert.deepEqual(await repo.findTemplate(templateId), originalTemplate);
});

test("invalid dates, wrong owners, stale/deleted assignments and failed saves publish no date changes", async () => {
  const { service, repo, storage, entries, writes } = fixture();
  const { templateId, assignments: [a] } = await service.saveWorkout({ draft: workoutDraft(), reusable: true, clientIds: ["1"] });
  const target = assignmentTarget(a), before = writes.length;
  for (const invalid of ["12/31/2026", "2026-02-29", "2027-04-31", "", "2027-01-01T12:00:00Z"]) {
    await assert.rejects(service.setAssignmentDate(target, invalid), /real calendar date/);
    await assert.rejects(service.assignTemplate({ templateId, clientIds: ["2"], scheduledDate: invalid }), /real calendar date/);
  }
  await assert.rejects(service.setAssignmentDate({ ...target, clientId: "2" }, today), /no longer assigned/);
  const store = storage.setItem;
  storage.setItem = async () => { throw new Error("Disk full"); };
  await assert.rejects(service.setAssignmentDate(target, today), /Disk full/);
  assert.equal(writes.length, before); assert.deepEqual(await repo.findAssignment(a.id), a);
  storage.setItem = store;
  await service.setAssignmentDate(target, today);
  await assert.rejects(service.setAssignmentDate(target, tomorrow), /assignment changed/);
  const raw = JSON.parse(entries.get(workoutLibraryKey)); raw.data.assignments[0].workout.scheduledDate = "Monday";
  assert.throws(() => decodeWorkoutLibrary(JSON.stringify(raw)), /could not be read/);
  await service.removeAssignment(assignmentTarget(await repo.findAssignment(a.id)));
  await assert.rejects(service.setAssignmentDate(target, tomorrow), /no longer assigned/);
});

test("a future seed becomes today's workout without rewriting it, and first-launch dates do not drift on restart", async () => {
  const { open } = fixture();
  const sample = { id: "lower", clientId: "1", templateId: "t", assignedAt: "2026-10-01T10:00:00Z", workout: {
    id: "lower", title: "Lower Body", scheduledDate: tomorrow, status: "upcoming", exercises: [
      { id: "squat", name: "Squat", sets: 1, reps: 2, weight: "Bodyweight", completed: false }] } };
  const data = { ...libraryData(), assignments: [sample] };
  const initial = open(data); await initial.load();
  const restarted = open({ ...data, assignments: [{ ...sample, workout: { ...sample.workout, scheduledDate: "2027-01-04" } }] });
  assert.deepEqual(await restarted.findAssignment(sample.id), sample);
  assert.equal(resolveClientWorkout(data, "1", tomorrow).id, sample.id);
  assert.equal(clientHomeWorkouts(data, undefined, tomorrow).featured.id, sample.id);
  assert.equal(getWorkoutCardLabels(sample.workout, null, today).status, "Upcoming workout");
  assert.equal(getWorkoutCardLabels(sample.workout, null, tomorrow).status, "Today's workout");
  assert.equal(getWorkoutCardLabels(sample.workout, { workoutId: sample.id, timer: { status: "ended" }, outcome: "completed" }, today).status, "Workout completed");
  assert.deepEqual([undefined, today, tomorrow, "2026-12-30"].map((d) => scheduleStatus(d, today)), ["Unscheduled", "Today", "Upcoming", "Past date"]);
});

test("months align to Sunday, include leap days and navigate across shorter months and calendar years", () => {
  const leap = workoutMonth([], "2028-02-29");
  assert.equal(leap[0][2].day, "2028-02-01");
  assert.deepEqual(leap[0].slice(0, 2), [null, null]);
  assert.equal(leap.flat().filter(Boolean).length, 29);
  assert.equal(leap.at(-1)[2].day, "2028-02-29");
  assert.equal(workoutMonth([], "2026-08-31").length, 6);
  assert.equal(workoutMonth([], "2026-02-01").length, 4);
  assert.equal(shiftCalendarMonth("2026-01-31", 1), "2026-02-01");
  assert.equal(shiftCalendarMonth("2026-01-01", -1), "2025-12-01");
  assert.equal(calendarMonthLabel(shiftCalendarMonth(today, 1)), "January 2027");
  assert.equal(monthStart(shiftCalendarDay(today, 1)), "2027-01-01");
});

test("month markers count only the calendar's clients and follow rescheduling, clearing and removal", async () => {
  const { repo, service } = fixture();
  const { templateId, assignments: [mine] } = await service.saveWorkout({ draft: workoutDraft(), reusable: true, clientIds: ["1", "2"], scheduledDate: today });
  await service.assignTemplate({ templateId, clientIds: ["1"], scheduledDate: today });
  const marker = (day, clientId) => workoutMonth(scopeWorkoutLibrary(repo.getState().data, clientId).assignments, day).flat().find((cell) => cell?.day === day).count;
  assert.equal(marker(today), 3); assert.equal(marker(today, "1"), 2); assert.equal(marker(today, "2"), 1);
  await service.setAssignmentDate(assignmentTarget(mine), tomorrow);
  assert.equal(marker(today, "1"), 1); assert.equal(marker(tomorrow, "1"), 1); assert.equal(marker(tomorrow, "2"), 0);
  await service.setAssignmentDate(assignmentTarget(await repo.findAssignment(mine.id)), undefined);
  assert.equal(marker(tomorrow), 0);
  await service.removeAssignment(assignmentTarget(await repo.findAssignment(mine.id)));
  assert.equal(marker(today), 2);
});

test("rescheduling preserves a completed alternative and the exact performed sets in history", async () => {
  const { repo, service, storage, entries } = fixture();
  const { assignments: [copy] } = await service.saveWorkout({ draft: workoutDraft(), clientIds: ["2"], reusable: false, scheduledDate: today });
  const training = createWorkoutSessionService(createWorkoutSessionStore(storage), Date.now, { getClientId: () => "2" });
  const running = await training.changeSession(copy.workout, await training.openWorkout(copy.workout), "start");
  const exercises = running.exercises.map((row) => toggleExercisePerformance(chooseExerciseAlternative(row, true)));
  await training.changeSession(copy.workout, { ...running, exercises }, "finish");
  const bytes = entries.get(workoutSessionPrefix + copy.id);
  await service.setAssignmentDate(assignmentTarget(copy), tomorrow);
  const [history] = await training.listHistory("2");
  assert.equal(entries.get(workoutSessionPrefix + copy.id), bytes);
  assert.equal(performedExerciseName(history.session.exercises[0]), "Push-up");
  assert.deepEqual(history.session.exercises[0].actualSets, exercises[0].actualSets);
  assert.equal(getWorkoutCardLabels((await repo.findAssignment(copy.id)).workout, history.session, today).status, "Workout completed");
});
