import { exerciseKey } from "./coachTips";
import { exerciseCatalog } from "./exerciseCatalog";
import { resetSetPerformance } from "./setPerformance";
import type { WorkoutExercise } from "./workout";

// K2F-75: the coach assigns at most one alternative per exercise (by name).
// The client swaps it in on the same row, so progress still counts one exercise.

export type ExerciseOption = { name: string; instructions?: string; isAlternative: boolean };

export function getAlternativeName(exercise: Pick<WorkoutExercise, "alternative">): string | null {
  return exercise.alternative?.trim() || null;
}

export function isUsingAlternative(exercise: Pick<WorkoutExercise, "alternative" | "usingAlternative">): boolean {
  return exercise.usingAlternative === true && getAlternativeName(exercise) !== null;
}

export function performedExerciseName(exercise: Pick<WorkoutExercise, "name" | "alternative" | "usingAlternative">): string {
  return isUsingAlternative(exercise) ? getAlternativeName(exercise)! : exercise.name;
}

// Assigned exercise first, then its alternative. Empty when no alternative exists.
export function getExerciseOptions(exercise: Pick<WorkoutExercise, "name" | "instructions" | "alternative">): ExerciseOption[] {
  const alternative = getAlternativeName(exercise);
  if (!alternative) return [];
  const catalogEntry = exerciseCatalog.find((entry) => exerciseKey(entry.name) === exerciseKey(alternative));
  return [
    { name: exercise.name, instructions: exercise.instructions?.trim() || undefined, isAlternative: false },
    { name: alternative, instructions: catalogEntry?.instructions, isAlternative: true },
  ];
}

// Switching clears this exercise's logged sets: reps and weight for one movement
// do not describe the other.
export function chooseExerciseAlternative(exercise: WorkoutExercise, useAlternative: boolean): WorkoutExercise {
  if (useAlternative === isUsingAlternative(exercise) || (useAlternative && !getAlternativeName(exercise))) return exercise;
  const { usingAlternative: _previous, ...rest } = exercise;
  return resetSetPerformance(useAlternative ? { ...rest, usingAlternative: true } : rest);
}

export function hasLoggedSets(exercise: Pick<WorkoutExercise, "actualSets">): boolean {
  return exercise.actualSets?.some((set) => set.completed || set.actualReps !== "" || set.actualWeightLb !== "") ?? false;
}
