import type { AssignedWorkout, WorkoutExercise } from "./workout";
import { prescribedSetDefaults } from "./setPerformance";
import { assignedCoachTip } from "./coachTips";
import { isCalendarDate } from "../utils/calendarDate";

export type TemplateExercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weightLb?: number;
  restSeconds?: number;
  instructions: string;
  coachNotes: string;
  alternative?: string;
};

export type WorkoutTemplate = {
  id: string;
  title: string;
  durationMinutes?: number;
  notes: string;
  exercises: TemplateExercise[];
  updatedAt: string;
};

export type DraftExercise = Omit<TemplateExercise, "sets" | "reps" | "weightLb" | "restSeconds"> & {
  sets: string; reps: string; weightLb: string; restSeconds?: string;
};

export type WorkoutDraft = {
  title: string;
  // Only assigned copies carry a schedule; templates stay reusable.
  scheduleLabel?: string;
  scheduledDate?: string;
  durationMinutes: string;
  notes: string;
  exercises: DraftExercise[];
};

export type ClientWorkoutAssignment = {
  id: string;
  clientId: string;
  templateId: string;
  assignedAt: string;
  revision?: number;
  workout: AssignedWorkout;
};

export type AssignmentTarget = { clientId: string; assignmentId: string; revision: number };

export function assignmentTarget(copy: ClientWorkoutAssignment): AssignmentTarget {
  return { clientId: copy.clientId, assignmentId: copy.id, revision: copy.revision ?? 0 };
}

export type WorkoutLibraryData = {
  templates: WorkoutTemplate[];
  assignments: ClientWorkoutAssignment[];
  previewClientId: string;
};

export const emptyWorkoutDraft = (): WorkoutDraft => ({ title: "", durationMinutes: "", notes: "", exercises: [] });

export function draftFromTemplate(template: WorkoutTemplate): WorkoutDraft {
  return {
    title: template.title, durationMinutes: template.durationMinutes?.toString() ?? "", notes: template.notes,
    exercises: template.exercises.map(({ restSeconds, ...exercise }) => ({ ...exercise,
      sets: String(exercise.sets), reps: String(exercise.reps), weightLb: exercise.weightLb?.toString() ?? "",
      ...(restSeconds === undefined ? {} : { restSeconds: String(restSeconds) }) })),
  };
}

export function validateWorkoutDraft(draft: WorkoutDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.title.trim()) errors.title = "Enter a workout name.";
  if (draft.title.length > 100) errors.title = "Use 100 characters or fewer.";
  if (draft.scheduledDate && !isCalendarDate(draft.scheduledDate)) errors.scheduledDate = "Choose a real calendar date.";
  if (draft.durationMinutes !== "" && (!/^\d+$/.test(draft.durationMinutes) || Number(draft.durationMinutes) < 1 || Number(draft.durationMinutes) > 480)) {
    errors.durationMinutes = "Use a whole number from 1 to 480 minutes, or leave blank.";
  }
  if (draft.exercises.length === 0) errors.exercises = "Add at least one exercise.";
  const ids = new Set<string>();
  for (const exercise of draft.exercises) {
    if (!exercise.id || ids.has(exercise.id)) errors.exercises = "Each exercise row needs a unique ID.";
    ids.add(exercise.id);
    if (!exercise.name.trim()) errors[exercise.id + ".name"] = "Enter an exercise name.";
    for (const [field, max] of [["sets", 50], ["reps", 200]] as const) {
      if (!/^\d+$/.test(exercise[field]) || Number(exercise[field]) < 1 || Number(exercise[field]) > max) {
        errors[exercise.id + "." + field] = `Use a whole number from 1 to ${max}.`;
      }
    }
    if (exercise.weightLb !== "" && (!/^\d+(?:\.\d+)?$/.test(exercise.weightLb) || Number(exercise.weightLb) > 2000)) {
      errors[exercise.id + ".weightLb"] = "Use 0–2000 lb, or leave blank. Zero means bodyweight / no added weight.";
    }
    const rest = exercise.restSeconds ?? "";
    if (rest !== "" && (!/^\d+$/.test(rest) || Number(rest) > 3600)) {
      errors[exercise.id + ".restSeconds"] = "Use a whole number from 0 to 3600 seconds, or leave blank.";
    }
  }
  return errors;
}

export function templateFromDraft(draft: WorkoutDraft, id: string, updatedAt: string): WorkoutTemplate {
  const errors = validateWorkoutDraft(draft);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  return {
    id, updatedAt, title: draft.title.trim(), durationMinutes: draft.durationMinutes ? Number(draft.durationMinutes) : undefined,
    notes: draft.notes.trim(), exercises: draft.exercises.map(({ restSeconds, ...exercise }) => ({
      ...exercise, name: exercise.name.trim(), sets: Number(exercise.sets), reps: Number(exercise.reps),
      weightLb: exercise.weightLb === "" ? undefined : Number(exercise.weightLb),
      ...(restSeconds === undefined || restSeconds === "" ? {} : { restSeconds: Number(restSeconds) }),
      instructions: exercise.instructions.trim(), coachNotes: exercise.coachNotes.trim(),
      alternative: exercise.alternative?.trim() || undefined,
    })),
  };
}

function prescribedExercise(exercise: TemplateExercise, id: string): WorkoutExercise {
  return { id, name: exercise.name, sets: exercise.sets, reps: exercise.reps,
    weight: exercise.weightLb === undefined ? "" : exercise.weightLb ? `${exercise.weightLb} lb` : "Bodyweight", completed: false,
    ...(exercise.restSeconds === undefined ? {} : { restSeconds: exercise.restSeconds }),
    instructions: exercise.instructions || undefined, coachNotes: exercise.coachNotes || undefined, alternative: exercise.alternative };
}

export function assignmentFromTemplate(template: WorkoutTemplate, clientId: string, id: string, assignedAt: string, author: string, scheduledDate?: string): ClientWorkoutAssignment {
  return {
    id, clientId, templateId: template.id, assignedAt,
    workout: {
      id, title: template.title, status: "current", durationMinutes: template.durationMinutes, ...(scheduledDate && { scheduledDate }),
      notes: template.notes || undefined, notesAuthor: template.notes ? author.trim() || "Coach" : undefined,
      notesUpdatedAt: template.notes ? assignedAt.slice(0, 10) : undefined,
      exercises: template.exercises.map((exercise) => prescribedExercise(exercise, `${id}-${exercise.id}`)),
    },
  };
}

export function draftFromAssignment({ workout, clientId }: ClientWorkoutAssignment): WorkoutDraft {
  return { title: workout.title, durationMinutes: workout.durationMinutes?.toString() ?? "", notes: workout.notes ?? "",
    ...(workout.scheduleLabel && { scheduleLabel: workout.scheduleLabel }),
    ...(workout.scheduledDate && { scheduledDate: workout.scheduledDate }),
    exercises: workout.exercises.map((e) => ({ id: e.id, name: e.name, sets: String(e.sets), reps: String(e.reps),
      weightLb: prescribedSetDefaults(e).actualWeightLb || e.weight, restSeconds: e.restSeconds?.toString() ?? "",
      instructions: e.instructions ?? "", coachNotes: assignedCoachTip(clientId, e) ?? "", alternative: e.alternative })) };
}

export function editAssignedWorkout({ workout: original, clientId }: ClientWorkoutAssignment, draft: WorkoutDraft, now: string, author: string): AssignedWorkout {
  const plan = templateFromDraft(draft, original.id, now);
  return { ...original, title: plan.title, durationMinutes: plan.durationMinutes, scheduledDate: draft.scheduledDate || undefined, scheduleLabel: draft.scheduleLabel?.trim() || undefined,
    ...(plan.notes === (original.notes ?? "") ? {} : { notes: plan.notes || undefined,
      notesAuthor: plan.notes ? author.trim() || "Coach" : undefined, notesUpdatedAt: plan.notes ? now.slice(0, 10) : undefined }),
    exercises: plan.exercises.map((row) => {
      const prior = original.exercises.find((e) => e.id === row.id);
      const updated = prescribedExercise(row, prior?.id ?? `${original.id}-${row.id}`);
      if (!prior) return updated;
      return { ...prior, ...updated, restSeconds: row.restSeconds, coachNotes: prior.coachNotes,
        recommendation: row.coachNotes === (assignedCoachTip(clientId, prior) ?? "") ? prior.recommendation : row.coachNotes };
    }) };
}

export function workoutTemplateSummary(template: WorkoutTemplate): string {
  const sets = template.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  return [`${template.exercises.length} ${template.exercises.length === 1 ? "exercise" : "exercises"}`, `${sets} ${sets === 1 ? "set" : "sets"}`,
    template.durationMinutes ? `${template.durationMinutes} min` : null].filter(Boolean).join(" · ");
}
