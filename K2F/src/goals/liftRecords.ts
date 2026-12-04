import { localDateString } from "../utils/calendarDate";
import { exerciseKey } from "../workouts/coachTips";
import { performedExerciseName } from "../workouts/exerciseAlternative";
import type { WorkoutHistoryEntry } from "../workouts/workoutSessionModel";
import type { GoalEntry } from "./goal";

export type LiftRecords = ReadonlyMap<string, GoalEntry[]>;

// A PR is the heaviest confirmed set with at least one rep, not a prescribed or estimated max.
export function liftRecords(history: readonly WorkoutHistoryEntry[], clientId: string | null): LiftRecords {
  const records = new Map<string, GoalEntry[]>();
  for (const { clientId: owner, session } of history) {
    if (owner !== clientId || session.timer.status !== "ended") continue;
    for (const exercise of session.exercises) {
      let best = 0;
      for (const set of exercise.actualSets ?? []) {
        const lb = Number(set.actualWeightLb);
        if ((set.completed ?? exercise.completed) && Number(set.actualReps) > 0 && Number.isFinite(lb) && lb > best) best = lb;
      }
      if (best > 0) {
        const key = exerciseKey(performedExerciseName(exercise));
        const entries = records.get(key) ?? [];
        entries.push({ date: localDateString(new Date(session.finishedAt)), value: best });
        records.set(key, entries);
      }
    }
  }
  return records;
}
