import assert from "node:assert/strict";
import test from "node:test";
import { registerWorkoutTypes } from "./helpers/workout-test-support.mjs";

const hooks = registerWorkoutTypes();
const { createWorkoutLibraryRepository, workoutLibraryKey } = await import("../src/workouts/workoutLibraryRepository.ts");
const { createWorkoutLibraryService } = await import("../src/workouts/workoutLibraryService.ts");
const { draftFromTemplate, validateWorkoutDraft } = await import("../src/workouts/workoutLibraryModel.ts");
const { parseWorkoutLibrary } = await import("../src/workouts/workoutMigrations.ts");
const { resolveClientWorkout, resolveWorkoutById, canPreviewWorkout, assignmentForDisplay, clientHomeWorkouts } = await import("../src/workouts/workoutAssignmentLookup.ts");
hooks.deregister();

const draft = () => ({ title: "Upper Body Strength", durationMinutes: "45", notes: "Keep a controlled tempo.", exercises: [{
  id: "bench", name: "Bench Press", sets: "3", reps: "8", weightLb: "132.5", instructions: "Keep feet planted.",
  coachNotes: "Pause briefly at the bottom.", alternative: "Push-up",
}] });
const initial = () => ({ templates: [], assignments: [], previewClientId: "1" });
const request = (value = draft(), clientIds = [], existingTemplateId) => ({ draft: value, clientIds, reusable: true, existingTemplateId });

function fixture() {
  const entries = new Map();
  const storage = { async getItem(key) { return entries.get(key) ?? null; },
    async setItem(key, value) { entries.set(key, value); } };
  let sequence = 0;
  const create = () => {
    const repository = createWorkoutLibraryRepository(storage, initial());
    const service = createWorkoutLibraryService(repository, {
      makeId: (prefix) => `${prefix}-${++sequence}`, now: () => "2026-11-08T12:00:00.000Z", getAuthorName: () => "Coach Sam",
      clients: { async listClientIds() { return ["1", "2"]; } },
    });
    return { ...repository, ...service };
  };
  return { entries, storage, create, repo: create() };
}

test("workout validation supports decimal pounds/bodyweight and rejects missing or invalid prescriptions", () => {
  assert.deepEqual(validateWorkoutDraft(draft()), {});
  const bodyweight = draft(); bodyweight.exercises[0].weightLb = "0";
  assert.deepEqual(validateWorkoutDraft(bodyweight), {});
  for (const [field, value] of [["sets", "0"], ["sets", "1.5"], ["reps", ""], ["reps", "-1"], ["weightLb", "-5"], ["weightLb", "NaN"]]) {
    const invalid = draft(); invalid.exercises[0][field] = value;
    assert.ok(validateWorkoutDraft(invalid)["bench." + field]);
  }
  assert.ok(validateWorkoutDraft({ ...draft(), title: " " }).title);
  assert.ok(validateWorkoutDraft({ ...draft(), durationMinutes: "0" }).durationMinutes);
  assert.ok(validateWorkoutDraft({ ...draft(), exercises: [] }).exercises);
});

test("saving and assigning to multiple clients persists independent workout snapshots with notes", async () => {
  const { repo, create } = fixture();
  const result = await repo.saveWorkout(request(draft(), ["1", "2", "2"]));
  assert.equal(result.assignments.length, 2);
  const [first, second] = result.assignments;
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.workout.exercises[0].id, second.workout.exercises[0].id);
  assert.equal(first.workout.notes, "Keep a controlled tempo.");
  assert.equal(first.workout.notesAuthor, "Coach Sam");
  assert.equal(first.workout.notesUpdatedAt, "2026-11-08");
  assert.equal(first.workout.exercises[0].coachNotes, "Pause briefly at the bottom.");
  assert.equal(first.workout.exercises[0].alternative, "Push-up");
  assert.equal(first.workout.exercises[0].weight, "132.5 lb");
  assert.equal(first.workout.exercises[0].completed, false);
  assert.equal(first.workout.exercises[0].actualSets, undefined);
  const restarted = create(); await restarted.load();
  assert.deepEqual(restarted.getState().data, JSON.parse(JSON.stringify(repo.getState().data)));
});

test("optional duration and notes stay absent in a bodyweight assignment", async () => {
  const { repo } = fixture();
  const optional = draft(); optional.notes = " "; optional.durationMinutes = "";
  optional.exercises[0].weightLb = "0"; optional.exercises[0].coachNotes = "";
  delete optional.exercises[0].alternative;
  const result = await repo.saveWorkout(request(optional, ["1"]));
  const workout = result.assignments[0].workout;
  assert.equal(workout.notes, undefined);
  assert.equal(workout.notesAuthor, undefined);
  assert.equal(workout.durationMinutes, undefined);
  assert.equal(workout.exercises[0].coachNotes, undefined);
  assert.equal(workout.exercises[0].alternative, undefined);
  assert.equal(workout.exercises[0].weight, "Bodyweight");
});

test("editing and deleting templates preserve already assigned notes, prescriptions and lookup IDs", async () => {
  const { repo, entries } = fixture();
  const result = await repo.saveWorkout(request(draft(), ["2"]));
  const assigned = JSON.parse(JSON.stringify(result.assignments[0]));
  const edited = draft(); edited.title = "Updated plan"; edited.notes = "Different note"; edited.exercises[0].weightLb = "150";
  await repo.saveWorkout(request(edited, [], result.templateId));
  assert.deepEqual(repo.getState().data.assignments[0], assigned);
  await repo.deleteTemplate(result.templateId);
  assert.equal(repo.getState().data.templates.length, 0);
  assert.deepEqual(resolveWorkoutById(repo.getState().data, assigned.id, assigned.clientId), assigned.workout);
  assert.equal(parseWorkoutLibrary(entries.get(workoutLibraryKey)).assignments.length, 1);
});

test("a note saved as the title is shown separately only for an exact linked-template match, without editing the assignment", async () => {
  const { repo } = fixture();
  const { assignments: [original] } = await repo.saveWorkout(request(draft(), ["2"]));
  const templates = repo.getState().data.templates;
  const workout = Object.freeze({ ...original.workout, title: original.workout.notes, notes: undefined });
  const legacy = { ...original, workout };
  const display = assignmentForDisplay(legacy, templates);
  assert.deepEqual(display, { ...workout, title: templates[0].title, notes: workout.title });
  assert.equal(display.exercises, workout.exercises);
  assert.equal(assignmentForDisplay(original, templates), original.workout);
  assert.equal(assignmentForDisplay(legacy, [{ ...templates[0], id: "another-template" }]), workout);
  assert.equal(assignmentForDisplay(legacy, [{ ...templates[0], notes: "A different note" }]), workout);
  assert.equal(assignmentForDisplay(legacy, []), workout);
});

test("duplicate is independently editable; assignment-only drafts do not create reusable templates", async () => {
  const { repo } = fixture();
  const saved = await repo.saveWorkout(request());
  const copiedId = await repo.duplicateTemplate(saved.templateId);
  const copy = repo.getState().data.templates.find((template) => template.id === copiedId);
  const edited = draftFromTemplate(copy); edited.exercises[0].reps = "12";
  await repo.saveWorkout(request(edited, [], copiedId));
  assert.equal(repo.getState().data.templates.find((template) => template.id === saved.templateId).exercises[0].reps, 8);
  assert.equal(repo.getState().data.templates.length, 2);
  await repo.saveWorkout({ ...request(draft(), ["2"]), reusable: false });
  assert.equal(repo.getState().data.templates.length, 2);
  assert.equal(repo.getState().data.assignments.length, 1);
});

test("client preview isolation and latest assignment work while preserving earlier session lookups", async () => {
  const { repo, create } = fixture();
  const first = await repo.saveWorkout(request(draft(), ["1"]));
  const second = await repo.assignTemplate({ templateId: first.templateId, clientIds: ["2"] });
  const replacement = await repo.assignTemplate({ templateId: first.templateId, clientIds: ["1"] });
  await repo.setPreviewClient("2");
  const data = repo.getState().data;
  assert.equal(resolveClientWorkout(data, "1").id, replacement[0].id);
  assert.equal(resolveClientWorkout(data, "2").id, second[0].id);
  assert.equal(resolveClientWorkout(data, "3"), null);
  assert.equal(canPreviewWorkout(data, second[0].id, "1"), false);
  assert.equal(canPreviewWorkout(data, second[0].id, "2"), true);
  assert.equal(resolveWorkoutById(data, first.assignments[0].id, "1").id, first.assignments[0].id);
  const restarted = create(); await restarted.load();
  assert.equal(restarted.getState().data.previewClientId, "2");
});

test("Home shows a single scheduled workout and a different unfinished session only for the selected client", async () => {
  const { repo } = fixture();
  const today = "2026-11-08";
  const { assignments: [undated], templateId } = await repo.saveWorkout(request(draft(), ["2"]));
  const [first, foreign] = await repo.assignTemplate({ templateId, clientIds: ["2", "1"], scheduledDate: today });
  const [newer] = await repo.assignTemplate({ templateId, clientIds: ["2"], scheduledDate: today });
  const [future] = await repo.assignTemplate({ templateId, clientIds: ["2"], scheduledDate: "2026-11-09" });
  await repo.setPreviewClient("2");
  const data = repo.getState().data;
  const home = (activeId, date = today) => clientHomeWorkouts(data, activeId, date);
  for (const activeId of [undefined, newer.id, foreign.id, "removed"]) assert.deepEqual(home(activeId), { featured: newer.workout, otherActive: null });
  assert.deepEqual(home(first.id), { featured: first.workout, otherActive: null });
  assert.deepEqual(home(undated.id), { featured: newer.workout, otherActive: undated.workout });
  assert.deepEqual(home(undefined, "2026-11-09"), { featured: future.workout, otherActive: null });
  assert.deepEqual(home(undated.id, "2026-12-01"), { featured: undated.workout, otherActive: null });
  assert.deepEqual(home(undefined, "2026-12-01"), { featured: null, otherActive: null });
});

test("a current but undated demo copy is not mislabelled as today's workout", () => {
  const sample = { id: "today", status: "current", title: "Undated sample" };
  const data = { ...initial(), assignments: [{ id: sample.id, workout: sample, clientId: "1" }] };
  assert.equal(clientHomeWorkouts(data).featured, null);
  assert.equal(clientHomeWorkouts({ ...data, previewClientId: "2" }, sample.id).featured, null);
  assert.equal(clientHomeWorkouts(initial(), sample.id).featured, null);
});

test("invalid assignment selections, missing templates and malformed stored data do not overwrite saved work", async () => {
  const { repo, entries, create } = fixture();
  await assert.rejects(repo.saveWorkout(request(draft(), ["unknown"])), /no longer available/);
  await assert.rejects(repo.saveWorkout({ ...request(), reusable: false }), /Select clients/);
  await assert.rejects(repo.assignTemplate({ templateId: "missing", clientIds: ["1"] }), /available workout template/);
  entries.set(workoutLibraryKey, "broken JSON");
  const broken = create(); await broken.load();
  assert.equal(broken.getState().status, "error");
  await assert.rejects(broken.saveWorkout(request()));
  assert.equal(entries.get(workoutLibraryKey), "broken JSON");
});

test("failed writes publish no false success and later saves recover without lost concurrent updates", async () => {
  const { repo, storage } = fixture();
  await repo.load();
  const before = repo.getState();
  const write = storage.setItem;
  storage.setItem = async () => { throw new Error("Disk full"); };
  await assert.rejects(repo.saveWorkout(request(draft(), ["1"])), /Disk full/);
  assert.equal(repo.getState(), before);
  storage.setItem = write;
  await Promise.all([repo.saveWorkout(request(draft(), ["1"])),
    repo.saveWorkout(request({ ...draft(), title: "Second" }, ["2"]))]);
  assert.equal(repo.getState().data.templates.length, 2);
  assert.equal(repo.getState().data.assignments.length, 2);
});
