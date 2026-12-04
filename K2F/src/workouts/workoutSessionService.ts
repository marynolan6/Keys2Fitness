import type { AssignedWorkout } from "./workout";
import type { WorkoutSession } from "./workoutSessionModel";
import type { WorkoutSessionRepository } from "./workoutRepositories";
import { initializeSetPerformance, resetSetPerformance } from "./setPerformance";
import { initialWorkoutTimer, transitionWorkoutTimer } from "./workoutTimer";
import { getWorkoutProgress } from "./workoutProgress";
import { getClientWorkoutHistory } from "./workoutHistory";

export type WorkoutTimerAction = "start" | "pause" | "resume" | "end" | "finish";
export type WorkoutSessionService = ReturnType<typeof createWorkoutSessionService>;

export type WorkoutActivity = {
  id: string; clientId: string; clientName: string; workoutName: string; completedAt: number;
  workoutStatus: "completed" | "ended-early";
};

export function createNewWorkoutSession(workout: AssignedWorkout): WorkoutSession {
  return { workoutId: workout.id, exercises: workout.exercises.map(resetSetPerformance), timer: { ...initialWorkoutTimer } };
}

// Started checkpoints written before attempt IDs use the same identity on restore and completion.
const attemptId = (session: WorkoutSession) => session.sessionId ?? `legacy-${session.workoutId}-${session.timer.runningSince ?? session.updatedAt ?? 0}`;

export function createWorkoutSessionService(repository: WorkoutSessionRepository, now = Date.now, context: {
  makeId?: () => string; getClientId?: (workoutId: string) => string;
} = {}) {
  let sequence = 0;
  const makeId = context.makeId ?? (() => `attempt-${now()}-${++sequence}`);
  const getClientId = context.getClientId ?? (() => "1");
  async function openWorkout(workout: AssignedWorkout, resume = false): Promise<WorkoutSession> {
    const saved = await repository.loadWorkoutSession(workout.id);
    if (!saved || saved.timer.status === "ready") return createNewWorkoutSession(workout);
    // Ended checkpoints are results, not editable plans. Do not manufacture set
    // rows from the prescription when an older result has no recorded sets.
    const session = { ...saved, exercises: saved.timer.status === "ended" ? saved.exercises : saved.exercises.map(initializeSetPerformance) };
    // Stable identity for a previously started legacy checkpoint; do not invent
    // successful completion records for old ended sessions.
    session.sessionId = attemptId(session);
    const timer = resume ? transitionWorkoutTimer(session.timer, "resume", now()) : session.timer;
    if (timer !== session.timer) await repository.saveWorkoutSession({ ...session, timer });
    return { ...session, timer };
  }

  async function changeSession(workout: AssignedWorkout, session: WorkoutSession, action: WorkoutTimerAction): Promise<WorkoutSession> {
    if (action === "finish" || action === "end") {
      if (session.timer.status === "ended") return session;
      if (session.timer.status !== "running" && session.timer.status !== "paused") throw new Error("Start the workout before finishing it.");
      const exercises = session.exercises.map(initializeSetPerformance);
      if (action === "finish") {
        // The coach may edit the next prescription while this attempt is in progress.
        const checkpoint = await repository.loadWorkoutSession(workout.id);
        const required = checkpoint && attemptId(checkpoint) === attemptId(session) ? checkpoint.exercises : workout.exercises;
        if (!getWorkoutProgress(exercises).isComplete || !required.length ||
            !required.every((row) => exercises.some((exercise) => exercise.id === row.id && exercise.completed))) {
          throw new Error("Complete every exercise and performed set before confirming completion.");
        }
      }
      const finishedAt = now();
      const sessionId = attemptId(session);
      const next = { ...session, exercises, sessionId, finishedAt,
        outcome: action === "finish" ? "completed" as const : "ended-early" as const,
        timer: transitionWorkoutTimer(session.timer, "end", finishedAt) };
      return repository.finalizeWorkoutSession({ id: sessionId, clientId: getClientId(workout.id), title: workout.title, session: next });
    }
    const timer = transitionWorkoutTimer(session.timer, action, now());
    if (timer === session.timer) return session;
    const newAttempt = action === "start";
    const next: WorkoutSession = newAttempt
      ? { workoutId: workout.id, exercises: workout.exercises.map(resetSetPerformance), timer, sessionId: makeId(), startedAt: timer.runningSince! }
      : { ...session, timer };
    await repository.saveWorkoutSession(next);
    return next;
  }

  async function listRecentClientActivity(clients: readonly { id: string; name: string }[]): Promise<WorkoutActivity[]> {
    if (!clients.length) return [];
    const names = new Map(clients.map(({ id, name }) => [id, name]));
    const entries = await repository.listWorkoutHistory([...names.keys()]);
    const through = now();
    const since = through - 7 * 24 * 60 * 60 * 1000;
    return entries.flatMap(({ id, clientId, title, session }) => {
      const clientName = names.get(clientId);
      if (clientName === undefined || session.timer.status !== "ended" || session.finishedAt < since || session.finishedAt > through) return [];
      return [{ id: JSON.stringify([clientId, session.workoutId, id]), clientId, clientName,
        workoutName: title.trim() || "Workout", completedAt: session.finishedAt, workoutStatus: session.outcome }];
    }).sort((a, b) => b.completedAt - a.completedAt || a.id.localeCompare(b.id));
  }

  return { openWorkout, changeSession, listRecentClientActivity,
    checkpoint: (session: WorkoutSession) => repository.saveWorkoutSession(session),
    findActiveWorkout: (isAvailable?: (id: string) => boolean) => repository.loadActiveWorkoutSession(isAvailable),
    listHistory: async (clientId: string) => getClientWorkoutHistory(await repository.listWorkoutHistory(clientId), clientId),
  };
}
