import { calendarDateLabel, isCalendarDate } from "../utils/calendarDate";
import type { AssignedWorkout } from "./workout";
import type { ClientWorkoutAssignment } from "./workoutLibraryModel";

export function validateScheduledDate(day?: string) {
  if (day !== undefined && !isCalendarDate(day)) throw new Error("Choose a real calendar date.");
}

export const scheduleSummary = ({ scheduledDate, scheduleLabel }: AssignedWorkout) =>
  [scheduledDate ? calendarDateLabel(scheduledDate) : "Not scheduled", scheduleLabel?.trim()].filter(Boolean).join(" · ");

export function scheduleStatus(day: string | undefined, today: string) {
  return !day ? "Unscheduled" : day === today ? "Today" : day > today ? "Upcoming" : "Past date";
}

export type CalendarView = { kind: "upcoming" | "unscheduled" } | { kind: "day"; day: string };

// The caller supplies the scoped assignments; group by scheduled day, never by assignedAt or title.
export function calendarGroups(assignments: readonly ClientWorkoutAssignment[], view: CalendarView, today: string) {
  const groups = new Map<string, ClientWorkoutAssignment[]>();
  for (const copy of assignments) {
    const day = copy.workout.scheduledDate ?? "";
    const visible = view.kind === "day" ? day === view.day : view.kind === "upcoming" ? day >= today : !day;
    if (!visible) continue;
    const group = groups.get(day);
    if (group) group.push(copy);
    else groups.set(day, [copy]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
