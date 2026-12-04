import { assignmentTarget, draftFromAssignment, draftFromTemplate, emptyWorkoutDraft, type AssignmentTarget, type ClientWorkoutAssignment, type DraftExercise, type WorkoutDraft, type WorkoutTemplate } from "./workoutLibraryModel";
import type { SaveWorkoutResult } from "./workoutLibraryService";

export type ExercisePickerState = { kind: "add" } | { kind: "alternative"; id: string } | null;
export type WorkoutEditorResult = SaveWorkoutResult | "assignment-updated";
type EditorWorkflow = { status: "editing" } | { status: "confirming" } | { status: "saving" } | { status: "saved"; result: WorkoutEditorResult } | { status: "error"; message: string };
export type WorkoutEditorState = {
  draft: WorkoutDraft;
  assignment?: AssignmentTarget;
  selectedClients: string[];
  reusable: boolean;
  picker: ExercisePickerState;
  errors: Record<string, string>;
  workflow: EditorWorkflow;
};

export type WorkoutEditorAction =
  | { type: "field-changed"; field: "title" | "durationMinutes" | "notes" | "scheduleLabel" | "scheduledDate"; value: string }
  | { type: "exercise-changed"; id: string; update: Partial<DraftExercise> }
  | { type: "exercise-added"; exercise: DraftExercise }
  | { type: "exercise-removed"; id: string }
  | { type: "exercise-moved"; id: string; toIndex: number }
  | { type: "clients-selected"; ids: string[] }
  | { type: "reusable-toggled" }
  | { type: "picker-opened"; picker: Exclude<ExercisePickerState, null> }
  | { type: "picker-closed" }
  | { type: "validation-failed"; errors: Record<string, string> }
  | { type: "confirmation-requested" }
  | { type: "confirmation-canceled" }
  | { type: "draft-discarded"; initial: WorkoutEditorState }
  | { type: "save-started" }
  | { type: "save-succeeded"; result: WorkoutEditorResult }
  | { type: "save-failed"; error: string };

export function createWorkoutEditorState(options: { template?: WorkoutTemplate; assignment?: ClientWorkoutAssignment; initialClientId?: string; availableClientIds: readonly string[] }): WorkoutEditorState {
  return {
    draft: options.assignment ? draftFromAssignment(options.assignment) : options.template ? draftFromTemplate(options.template) : emptyWorkoutDraft(),
    ...(options.assignment && { assignment: assignmentTarget(options.assignment) }),
    selectedClients: !options.assignment && options.initialClientId && options.availableClientIds.includes(options.initialClientId) ? [options.initialClientId] : [],
    reusable: !options.assignment, picker: null, errors: {}, workflow: { status: "editing" },
  };
}

export function workoutEditorReducer(state: WorkoutEditorState, action: WorkoutEditorAction): WorkoutEditorState {
  if (action.type === "save-succeeded") return state.workflow.status === "saving" ? { ...state, workflow: { status: "saved", result: action.result } } : state;
  if (action.type === "save-failed") return state.workflow.status === "saving" ? { ...state, workflow: { status: "error", message: action.error } } : state;
  if (state.workflow.status === "saving" || state.workflow.status === "saved") return state;
  if (action.type === "draft-discarded") return action.initial;
  if (action.type === "confirmation-canceled") return { ...state, workflow: { status: "editing" } };
  if (state.workflow.status === "confirming" && action.type !== "save-started") return state;
  const edited = { ...state, workflow: { status: "editing" } as const };
  switch (action.type) {
    case "field-changed": {
      const errors = { ...state.errors }; delete errors[action.field];
      return { ...edited, errors, draft: { ...state.draft, [action.field]: action.value } };
    }
    case "exercise-changed": {
      const errors = { ...state.errors };
      for (const field of Object.keys(action.update)) delete errors[`${action.id}.${field}`];
      return { ...edited, errors, draft: { ...state.draft,
        exercises: state.draft.exercises.map((exercise) => exercise.id === action.id ? { ...exercise, ...action.update } : exercise) } };
    }
    case "exercise-added": return { ...edited, picker: null, errors: {}, draft: { ...state.draft, exercises: [...state.draft.exercises, action.exercise] } };
    case "exercise-removed": return { ...edited, draft: { ...state.draft, exercises: state.draft.exercises.filter((exercise) => exercise.id !== action.id) } };
    case "exercise-moved": {
      const rows = state.draft.exercises;
      const from = rows.findIndex(({ id }) => id === action.id);
      const to = action.toIndex;
      if (from < 0 || !Number.isInteger(to) || to < 0 || to >= rows.length || to === from) return state;
      const exercises = [...rows];
      exercises.splice(from, 1);
      exercises.splice(to, 0, rows[from]);
      return { ...edited, draft: { ...state.draft, exercises } };
    }
    case "clients-selected": return { ...edited, selectedClients: [...new Set(action.ids)] };
    case "reusable-toggled": return { ...edited, reusable: !state.reusable };
    case "picker-opened": return { ...state, picker: action.picker };
    case "picker-closed": return { ...state, picker: null };
    case "validation-failed": return { ...state, errors: action.errors, workflow: { status: "error", message: "Check the highlighted workout fields." } };
    case "save-started": return { ...state, errors: {}, workflow: { status: "saving" } };
    case "confirmation-requested": return { ...state, errors: {}, workflow: { status: "confirming" } };
  }
}

export function workoutEditFields({ draft, selectedClients, reusable }: WorkoutEditorState) {
  const { scheduleLabel = "", scheduledDate = "", exercises, ...fields } = draft;
  return [fields, scheduleLabel, scheduledDate, reusable, [...selectedClients].sort(),
    exercises.map(({ restSeconds = "", alternative = "", ...row }) => [row, restSeconds, alternative])];
}
