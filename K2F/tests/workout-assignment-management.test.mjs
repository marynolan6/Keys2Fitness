import assert from "node:assert/strict";
import test from "node:test";
import { registerWorkoutTypes, libraryData, memoryStorage, workoutDraft } from "./helpers/workout-test-support.mjs";

const hooks = registerWorkoutTypes();
const { createWorkoutLibraryRepository, workoutLibraryKey } = await import("../src/workouts/workoutLibraryRepository.ts");
const { createWorkoutLibraryService } = await import("../src/workouts/workoutLibraryService.ts");
const { assignmentTarget, draftFromAssignment } = await import("../src/workouts/workoutLibraryModel.ts");
const { clientHomeWorkouts, canPreviewWorkout, resolveClientWorkout, resolveWorkoutById } = await import("../src/workouts/workoutAssignmentLookup.ts");
const { createWorkoutSessionStore, workoutSessionPrefix } = await import("../src/workouts/workoutSessionStore.ts");
const { createWorkoutSessionService } = await import("../src/workouts/workoutSessionService.ts");
const { toggleExercisePerformance } = await import("../src/workouts/setPerformance.ts");
hooks.deregister();

function app() {
  const memory = memoryStorage();
  let seq = 0;
  const restart = () => createWorkoutLibraryRepository(memory.storage, libraryData());
  const repo = restart();
  const service = createWorkoutLibraryService(repo, { clients: { async listClientIds() { return ["1", "2"]; } },
    makeId: (kind) => `${kind}-${++seq}`, now: () => "2026-11-29T10:00:00Z", getAuthorName: () => "Coach Sam" });
  return { ...memory, restart, repo, service };
}

test("editing and removing one copy persists without affecting same-name assignments, their order or their source", async () => {
  const { repo, service, restart } = app();
  const { templateId, assignments: [one, two] } = await service.saveWorkout({ clientIds: ["1", "2"], reusable: true, draft: workoutDraft() });
  const [repeat] = await service.assignTemplate({ templateId, clientIds: ["1"] });
  const template = await repo.findTemplate(templateId);
  const edit = draftFromAssignment(one);
  edit.title = "Revised strength"; edit.durationMinutes = "42"; edit.scheduleLabel = "Week 6, Day 2"; edit.scheduledDate = "2026-11-29";
  Object.assign(edit.exercises[0], { weightLb: "0", restSeconds: "0", coachNotes: "Spencer only" });
  await service.updateAssignment(assignmentTarget(one), edit);
  const updated = await restart().findAssignment(one.id);
  assert.equal(updated.assignedAt, one.assignedAt); assert.equal(updated.templateId, templateId);
  assert.equal(updated.workout.exercises[0].id, one.workout.exercises[0].id);
  assert.equal(updated.workout.exercises[0].recommendation, "Spencer only");
  assert.deepEqual(draftFromAssignment(updated), edit);
  assert.equal(updated.workout.notesUpdatedAt, one.workout.notesUpdatedAt);
  assert.deepEqual((await repo.listAssignments()).map((a) => a.id), [repeat.id, one.id, two.id]);
  assert.equal(clientHomeWorkouts(repo.getState().data, undefined, edit.scheduledDate).featured.scheduleLabel, edit.scheduleLabel);
  await service.removeAssignment(assignmentTarget(updated));
  const reopened = restart();
  assert.deepEqual(await reopened.listAssignments(), [repeat, two]);
  assert.deepEqual(await reopened.findTemplate(templateId), template);
  assert.equal(clientHomeWorkouts(reopened.getState().data, one.id, edit.scheduledDate).featured, null);
  assert.equal(canPreviewWorkout(reopened.getState().data, one.id, "1"), false);
});

test("wrong client, invalid draft, stale edits and a stale removal confirmation cannot change another copy", async () => {
  const { repo, service, writes } = app();
  const { assignments: [copy] } = await service.saveWorkout({ clientIds: ["2"], reusable: false, draft: workoutDraft() });
  const target = assignmentTarget(copy);
  const draft = draftFromAssignment(copy);
  const before = writes.length;
  await assert.rejects(service.updateAssignment({ ...target, clientId: "1" }, draft), /no longer assigned/);
  await assert.rejects(service.removeAssignment({ ...target, clientId: "1" }), /no longer assigned/);
  await assert.rejects(service.updateAssignment(target, { ...draft, exercises: [] }), /Add at least one/);
  assert.equal(writes.length, before);
  await service.saveExerciseRecommendation({ ...target, exerciseId: draft.exercises[0].id, recommendation: "New guidance", expectedRecommendation: undefined });
  await assert.rejects(service.updateAssignment(target, draft), /assignment changed/);
  await assert.rejects(service.removeAssignment(target), /assignment changed/);
  const revised = await repo.findAssignment(copy.id);
  assert.equal(revised.workout.exercises[0].recommendation, "New guidance");
  await service.removeAssignment(assignmentTarget(revised));
  await assert.rejects(service.updateAssignment(assignmentTarget(revised), draft), /no longer assigned/);
  await assert.rejects(service.removeAssignment(assignmentTarget(revised)), /no longer assigned/);
  assert.deepEqual(await repo.listAssignments(), []);
  assert.deepEqual(await repo.listTemplates(), []);
});

test("a failed removal or edit keeps the saved copy and publishes nothing until a retry succeeds", async () => {
  const { repo, storage, entries, service } = app();
  const { assignments: [copy] } = await service.saveWorkout({ clientIds: ["1"], reusable: true, draft: workoutDraft() });
  const saved = entries.get(workoutLibraryKey);
  const target = assignmentTarget(copy);
  let notifications = 0; repo.subscribe(() => notifications++);
  const write = storage.setItem; storage.setItem = async () => { throw new Error("Disk full"); };
  await assert.rejects(service.removeAssignment(target), /Disk full/);
  await assert.rejects(service.updateAssignment(target, { ...workoutDraft(), title: "Not saved" }), /Disk full/);
  assert.equal(entries.get(workoutLibraryKey), saved); assert.equal(notifications, 0);
  assert.equal((await repo.findAssignment(copy.id)).workout.title, copy.workout.title);
  storage.setItem = write;
  await service.removeAssignment(target);
  assert.equal(notifications, 1);
});

test("an existing attempt keeps its exercises after an edit; unassignment hides Continue and preserves its archive", async () => {
  const { repo, service, storage, entries } = app();
  const { assignments: [copy] } = await service.saveWorkout({ clientIds: ["1"], reusable: false, draft: workoutDraft() });
  const sessions = createWorkoutSessionStore(storage);
  const training = createWorkoutSessionService(sessions);
  const running = await training.changeSession(copy.workout, await training.openWorkout(copy.workout), "start");
  const draft = draftFromAssignment(copy);
  draft.exercises = [{ ...draft.exercises[0], id: "squat", name: "Squat", weightLb: "" }];
  await service.updateAssignment(assignmentTarget(copy), draft);
  const updated = await repo.findAssignment(copy.id);
  assert.deepEqual((await training.openWorkout(updated.workout)).exercises, running.exercises);
  const finished = await training.changeSession(updated.workout, { ...running, exercises: running.exercises.map(toggleExercisePerformance) }, "finish");
  const next = await training.changeSession(updated.workout, finished, "start");
  assert.equal(next.exercises[0].name, "Squat");
  const archived = entries.get(workoutSessionPrefix + copy.id);
  const active = () => training.findActiveWorkout((id) => canPreviewWorkout(repo.getState().data, id, "1"));
  assert.equal((await active()).workoutId, copy.id);
  await service.removeAssignment(assignmentTarget(updated));
  assert.equal(await active(), null);
  assert.equal(resolveClientWorkout(repo.getState().data, "1"), null);
  assert.equal(entries.get(workoutSessionPrefix + copy.id), archived);
  assert.equal((await training.listHistory("1"))[0].session.exercises[0].name, "Bench Press");
});

test("the assignment editor shows the client's inherited tip and an explicit clear survives reopening", async () => {
  const { repo, service } = app();
  const plan = workoutDraft(); plan.exercises[0].coachNotes = "";
  const { assignments: [copy] } = await service.saveWorkout({ clientIds: ["2"], reusable: false, draft: plan });
  const draft = draftFromAssignment(copy);
  assert.match(draft.exercises[0].coachNotes, /Start lighter/);
  draft.exercises[0].coachNotes = "";
  await service.updateAssignment(assignmentTarget(copy), draft);
  const saved = await repo.findAssignment(copy.id);
  assert.equal(saved.workout.exercises[0].recommendation, "");
  assert.equal(draftFromAssignment(saved).exercises[0].coachNotes, "");
});

test("a legacy sample is promoted once; deleting it survives reload and no old link can recreate it", async () => {
  const { storage, entries } = memoryStorage();
  const sample = { id: "today", templateId: "template-today", clientId: "1", assignedAt: "2026-11-06T00:00:00Z",
    workout: { id: "today", title: "Sample", status: "current", exercises: [{ id: "bench", name: "Bench", sets: 1, reps: 2, weight: "", completed: false }] } };
  const fresh = { ...libraryData(), assignments: [sample] };
  const open = () => createWorkoutLibraryRepository(storage, fresh);
  entries.set(workoutLibraryKey, JSON.stringify({ schemaVersion: 3, data: libraryData() }));
  const repo = open(); assert.deepEqual(await repo.findAssignment("today"), sample);
  await repo.removeAssignment(assignmentTarget(sample));
  const restarted = open(); await restarted.load();
  assert.equal(clientHomeWorkouts(restarted.getState().data, "today").featured, null);
  assert.equal(canPreviewWorkout(restarted.getState().data, "today", "1"), false);
  assert.equal(resolveWorkoutById(restarted.getState().data, "today", "1"), undefined);
});
