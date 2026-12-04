import { calendarDateLabel, isCalendarDate, monthStart } from "../utils/calendarDate";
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

type ListView = { kind: "upcoming" | "unscheduled" } | { kind: "day"; day: string };
export type CalendarView = ListView | { kind: "month"; month?: string };

// The caller supplies the scoped assignments; group by scheduled day, never by assignedAt or title.
export function calendarGroups(assignments: readonly ClientWorkoutAssignment[], view: ListView, today: string) {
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

export function workoutMonth(assignments: readonly ClientWorkoutAssignment[], dayInMonth: string) {
  const first = monthStart(dayInMonth);
  const date = new Date(`${first}T00:00:00Z`);
  const offset = date.getUTCDay(); // Sunday is the first column.
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  const days = date.getUTCDate();
  const prefix = first.slice(0, 8);
  const counts = new Map<string, number>();
  for (const { workout: { scheduledDate } } of assignments) {
    if (scheduledDate?.startsWith(prefix)) counts.set(scheduledDate, (counts.get(scheduledDate) ?? 0) + 1);
  }
  return Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => Array.from({ length: 7 }, (_, column) => {
    const number = week * 7 + column - offset + 1;
    if (number < 1 || number > days) return null;
    const day = `${prefix}${String(number).padStart(2, "0")}`;
    return { day, number, count: counts.get(day) ?? 0 };
  }));
}
