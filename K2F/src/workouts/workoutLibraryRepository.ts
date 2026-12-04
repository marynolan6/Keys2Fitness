import type { AssignmentTarget, WorkoutLibraryData } from "./workoutLibraryModel";
import { decodeWorkoutLibrary, encodeWorkoutLibrary } from "./workoutMigrations";
import type { ObservableWorkoutLibraryRepository, SaveExerciseRecommendation, SaveWorkoutPlan, WorkoutLibraryState } from "./workoutRepositories";
import { createStorageQueue, type KeyValueStorage } from "../lib/queuedStorage";

// Retain the original key. The envelope carries its own schema version.
export const workoutLibraryKey = "keys2fitness:workout-library:v1";

export function createWorkoutLibraryRepository(storage: KeyValueStorage, initialData: WorkoutLibraryData): ObservableWorkoutLibraryRepository {
  let state: WorkoutLibraryState = { status: "loading", data: initialData, error: "" };
  let loading: Promise<void> | null = null;
  const queue = createStorageQueue();
  const listeners = new Set<() => void>();
  const publish = (next: WorkoutLibraryState) => { state = next; listeners.forEach((listener) => listener()); };

  async function load(): Promise<void> {
    if (state.status === "ready") return;
    if (loading) return loading;
    loading = queue.run(async () => {
      publish({ status: "loading", data: state.data, error: "" });
      try {
        const raw = await storage.getItem(workoutLibraryKey);
        const decoded = raw === null ? { data: initialData, migrated: false } : decodeWorkoutLibrary(raw, initialData.assignments);
        // Seed dated samples once; a cold start tomorrow must not move the calendar.
        if (raw === null || decoded.migrated) await storage.setItem(workoutLibraryKey, encodeWorkoutLibrary(decoded.data));
        publish({ status: "ready", data: decoded.data, error: "" });
      } catch (error) {
        publish({ status: "error", data: state.data, error: error instanceof Error ? error.message : "Your library could not be loaded." });
      }
    });
    try { await loading; } finally { loading = null; }
  }

  function requireReady(): WorkoutLibraryData {
    if (state.status !== "ready") throw new Error(state.status === "error" ? state.error : "Your workout library is still loading.");
    return state.data;
  }

  async function read<T>(select: (data: WorkoutLibraryData) => T): Promise<T> {
    await load();
    return queue.run(async () => select(requireReady()));
  }

  async function persist(update: (data: WorkoutLibraryData) => WorkoutLibraryData): Promise<void> {
    await load();
    await queue.run(async () => {
      const next = update(requireReady());
      await storage.setItem(workoutLibraryKey, encodeWorkoutLibrary(next));
      publish({ status: "ready", data: next, error: "" });
    });
  }

  async function saveWorkoutPlan(plan: SaveWorkoutPlan): Promise<void> {
    // Snapshot the command before queued I/O; callers can keep editing their drafts.
    const snapshot: SaveWorkoutPlan = JSON.parse(JSON.stringify(plan));
    await persist((data) => {
      if (snapshot.existingTemplateId) {
        const source = data.templates.find((template) => template.id === snapshot.existingTemplateId);
        if (!source) throw new Error("This template is no longer available.");
        if (snapshot.expectedTemplateUpdatedAt !== undefined && source.updatedAt !== snapshot.expectedTemplateUpdatedAt) {
          throw new Error("This workout changed during review. Cancel and select it again before assigning.");
        }
      }
      return { ...data,
        templates: snapshot.template ? [snapshot.template, ...data.templates.filter((template) => template.id !== snapshot.template!.id)] : data.templates,
        assignments: [...snapshot.assignments, ...data.assignments],
      };
    });
  }

  async function saveExerciseRecommendation(request: SaveExerciseRecommendation): Promise<void> {
    const command = { ...request };
    await persist((data) => {
      const assignment = data.assignments.find((item) => item.id === command.assignmentId && item.clientId === command.clientId);
      const exercise = assignment?.workout.exercises.find((item) => item.id === command.exerciseId);
      if (!assignment || !exercise) throw new Error("This client's assigned exercise is no longer available.");
      if (exercise.recommendation !== command.expectedRecommendation && exercise.recommendation !== command.recommendation) {
        throw new Error("This recommendation changed. Reopen the editor before saving.");
      }
      return { ...data, assignments: data.assignments.map((item) => item !== assignment ? item : { ...item, revision: (item.revision ?? 0) + 1,
        workout: { ...item.workout, exercises: item.workout.exercises.map((row) => row !== exercise ? row : {
          ...row, recommendation: command.recommendation,
        }) } }) };
    });
  }

  function reviewedAssignment(data: WorkoutLibraryData, target: AssignmentTarget) {
    const copy = data.assignments.find((item) => item.id === target.assignmentId && item.clientId === target.clientId);
    if (!copy) throw new Error("This workout is no longer assigned to this client.");
    if ((copy.revision ?? 0) !== target.revision) throw new Error("This assignment changed. Reopen it to review the latest version.");
    return copy;
  }

  return {
    getState: () => state, load,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    listTemplates: () => read((data) => data.templates),
    findTemplate: (id) => read((data) => data.templates.find((template) => template.id === id) ?? null),
    listAssignments: (clientId) => read((data) => clientId === undefined ? data.assignments : data.assignments.filter((assignment) => assignment.clientId === clientId)),
    findAssignment: (id) => read((data) => data.assignments.find((assignment) => assignment.id === id) ?? null),
    getPreviewClientId: () => read((data) => data.previewClientId),
    saveWorkoutPlan, saveExerciseRecommendation,
    updateAssignment: (target, workout) => persist((data) => {
      const copy = reviewedAssignment(data, target);
      if (workout.id !== copy.id) throw new Error("This workout does not match the assignment.");
      return { ...data, assignments: data.assignments.map((item) => item === copy ? { ...copy, revision: target.revision + 1, workout } : item) };
    }),
    removeAssignment: (target) => persist((data) => {
      const copy = reviewedAssignment(data, target);
      return { ...data, assignments: data.assignments.filter((item) => item !== copy) };
    }),
    deleteTemplate: (id) => persist((data) => ({ ...data, templates: data.templates.filter((template) => template.id !== id) })),
    setPreviewClient: (clientId) => persist((data) => ({ ...data, previewClientId: clientId })),
  };
}
