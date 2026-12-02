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

// Home features one workout for today. An unfinished workout remains resumable even on a different day.
export function clientHomeWorkouts(data: WorkoutLibraryData, activeId?: string, today = localDateString()) {
  const own = data.assignments.filter((item) => item.clientId === data.previewClientId);
  const active = own.find((item) => item.id === activeId);
  const scheduled = active?.workout.scheduledDate === today ? active : own.find((item) => item.workout.scheduledDate === today);
  const first = scheduled ?? active;
  return {
    featured: first ? assignmentForDisplay(first, data.templates) : null,
    otherActive: active && active !== first ? assignmentForDisplay(active, data.templates) : null,
  };
}
