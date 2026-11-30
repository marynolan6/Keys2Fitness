import type { AssignedWorkout } from "./workout";
import type { ClientWorkoutAssignment, WorkoutLibraryData, WorkoutTemplate } from "./workoutLibraryModel";
import { localDateString } from "../utils/calendarDate";

// Some early demo copies stored the coach's note as the title. Recognize only
// an exact match on the linked template, never guess from title length or wording.
export function assignmentForDisplay({ workout, templateId }: ClientWorkoutAssignment, templates: readonly WorkoutTemplate[]): AssignedWorkout {
  if (workout.notes?.trim()) return workout;
  const source = templates.find((template) => template.id === templateId);
  if (!source?.notes.trim() || source.notes.trim() !== workout.title.trim() || source.title === workout.title) return workout;
  return { ...workout, title: source.title, notes: workout.title };
}

export function resolveWorkoutById(data: WorkoutLibraryData, id: string, clientId: string) {
  const assignment = data.assignments.find((item) => item.id === id && item.clientId === clientId);
  return assignment && assignmentForDisplay(assignment, data.templates);
}

export function resolveClientWorkout(data: WorkoutLibraryData, clientId: string, today = localDateString()) {
  const copies = data.assignments.filter((assignment) => assignment.clientId === clientId);
  return (copies.find(({ workout }) => workout.scheduledDate === today) ?? copies.find(({ workout }) => workout.status === "current"))?.workout ?? null;
}

export function canPreviewWorkout(data: WorkoutLibraryData, id: string, clientId: string): boolean {
  return data.assignments.some((item) => item.id === id && item.clientId === clientId);
}

type HomeWorkoutRow = { workout: AssignedWorkout; assignedAt?: string };

// Pin Continue (or the latest assignment) in the same list. A repeated assignment
// of the same template is a different workout; identity is its ID, never its title.
export function clientHomeWorkoutRows(data: WorkoutLibraryData, activeId?: string, today = localDateString()): HomeWorkoutRow[] {
  const clientId = data.previewClientId;
  const rows = data.assignments.filter((item) => item.clientId === clientId && (item.workout.status === "current" || item.workout.scheduledDate === today || item.id === activeId)).map((item) => ({
    workout: assignmentForDisplay(item, data.templates), assignedAt: item.assignedAt,
  }));
  const active = rows.find((row) => row.workout.id === activeId) ?? rows.find((row) => row.workout.scheduledDate === today);
  if (active) return [active, ...rows.filter((row) => row !== active)];
  return rows;
}
