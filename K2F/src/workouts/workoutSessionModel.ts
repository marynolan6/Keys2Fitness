import type { AssignedWorkout } from "./workout";
import type { WorkoutTimer } from "./workoutTimer";
import { localDateString } from "../utils/calendarDate";

// Canonical application state. Legacy `paused` flags belong to storage migrations.
export type WorkoutSession = {
  workoutId: string;
  exercises: AssignedWorkout["exercises"];
  timer: WorkoutTimer;
  updatedAt?: number;
  sessionId?: string;
  startedAt?: number;
  finishedAt?: number;
  outcome?: "completed" | "ended-early";
};

export type WorkoutHistoryEntry = {
  id: string;
  clientId: string;
  title: string;
  session: WorkoutSession & { sessionId: string; finishedAt: number; outcome: "completed" | "ended-early" };
};

export function workoutHistoryTotals(entries: readonly WorkoutHistoryEntry[]) {
  const completed = entries.filter((entry) => entry.session.outcome === "completed");
  return { completed: completed.length, endedEarly: entries.length - completed.length,
    activeMs: completed.reduce((total, entry) => total + entry.session.timer.elapsedMs, 0) };
}

export function isWorkoutInProgress(session: WorkoutSession | null): boolean {
  return session !== null && (session.timer.status === "running" || session.timer.status === "paused");
}

export function getWorkoutCardLabels(workout: AssignedWorkout, session: WorkoutSession | null, today = localDateString()) {
  const matchingSession = session?.workoutId === workout.id ? session : null;
  const continuing = isWorkoutInProgress(matchingSession);
  const upcoming = workout.scheduledDate ? workout.scheduledDate > today : workout.status === "upcoming";
  return {
    continuing,
    status: continuing ? "Current workout"
      : matchingSession?.outcome === "completed" ? "Workout completed"
      : matchingSession?.timer.status === "ended" ? "Workout ended"
        : upcoming ? "Upcoming workout" : workout.scheduledDate && workout.scheduledDate < today ? "Past scheduled workout" : "Today's workout",
    action: continuing ? "Continue workout" : "View workout",
  };
}
