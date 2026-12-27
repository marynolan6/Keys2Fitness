// Local calendar date, "YYYY-MM-DD".
export type GoalDate = string;

export type GoalEntry = {
  date: GoalDate;
  value: number;
};

export type MeasurementType = "weight" | "waist" | "hips" | "arm";
export type GoalMetric = { type: MeasurementType } | { type: "lift-pr"; lift: string };
export type GoalType = GoalMetric["type"];

export type FitnessGoal = GoalMetric & {
  id: string;
  title: string;
  metricLabel: string;
  unit: string;
  // With no baseline, the first applicable reading on or after startDate becomes the start.
  startValue: number | null;
  targetValue: number;
  startDate: GoalDate;
  targetDate: GoalDate;
  // Recorded measurements, in any order.
  entries: GoalEntry[];
};

// "no-data": nothing recorded yet, so progress can't be measured.
// "achieved": a recorded measurement has reached the target.
export type GoalStatus = "no-data" | "in-progress" | "achieved";

export type GoalProgress = {
  status: GoalStatus;
  // The goal's starting point, or `null` while nothing has been recorded to start from.
  startValue: number | null;
  // Latest measurement or heaviest confirmed lift.
  currentValue: number;
  // Date of that value (the start date if nothing has been recorded yet).
  asOf: GoalDate;
  hasEntries: boolean;
  // 0–1, clamped.
  fraction: number;
  percent: number;
  // Distance already covered toward the target (always >= 0).
  changeSoFar: number;
  // Distance left to the target (always >= 0).
  remaining: number;
  direction: "decrease" | "increase";
  reached: boolean;
  // Date of the first measurement that hit the target, if any.
  achievedOn?: GoalDate;
};

// Newest first. "YYYY-MM-DD" strings sort chronologically.
export function sortEntriesNewestFirst(entries: GoalEntry[]): GoalEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

export function bestLiftEntry(entries: readonly GoalEntry[]) {
  return entries.reduce<GoalEntry | undefined>((best, row) => !best || row.value > best.value ||
    (row.value === best.value && row.date < best.date) ? row : best, undefined);
}

export function getGoalProgress(goal: FitnessGoal): GoalProgress {
  const { targetValue } = goal;
  const newestFirst = sortEntriesNewestFirst(goal.entries.filter((entry) => entry.date >= goal.startDate));
  const current = goal.type === "lift-pr" ? bestLiftEntry(newestFirst) : newestFirst[0];
  const startValue = goal.startValue ?? newestFirst[newestFirst.length - 1]?.value ?? null;
  if (startValue === null || !current) return noDataProgress(goal, startValue);
  const currentValue = current.value;

  const direction = goal.type !== "lift-pr" && targetValue < startValue ? "decrease" : "increase";
  const sign = direction === "decrease" ? -1 : 1;

  const total = (targetValue - startValue) * sign;
  const changeSoFar = Math.max(0, (currentValue - startValue) * sign);
  const remaining = Math.max(0, (targetValue - currentValue) * sign);
  const reached = remaining === 0;
  const fraction = reached ? 1 : total === 0 ? 0 : changeSoFar / total;
  const hitsTarget = (value: number) => (targetValue - value) * sign <= 0;
  const achievedOn = reached
    ? newestFirst.reverse().find((entry) => hitsTarget(entry.value))?.date
    : undefined;

  return {
    status: reached ? "achieved" : "in-progress",
    startValue,
    currentValue,
    asOf: current.date,
    hasEntries: true,
    fraction,
    percent: reached ? 100 : Math.min(99, Math.round(fraction * 100)),
    changeSoFar,
    remaining,
    direction,
    reached,
    achievedOn,
  };
}

function noDataProgress(goal: FitnessGoal, startValue: number | null): GoalProgress {
  return {
    status: "no-data",
    startValue,
    currentValue: startValue ?? goal.targetValue,
    asOf: goal.startDate,
    hasEntries: false,
    fraction: 0,
    percent: 0,
    changeSoFar: 0,
    remaining: startValue === null ? 0 : Math.abs(goal.targetValue - startValue),
    direction: startValue !== null && goal.targetValue < startValue ? "decrease" : "increase",
    reached: false,
  };
}

// Measurement values are stored in backend units but displayed in imperial units.
export function describeGoalProgress(goal: FitnessGoal, progress: GoalProgress): string {
  if (goal.type === "lift-pr") return progress.hasEntries
    ? `Best confirmed ${goal.lift}: ${formatMeasurement(progress.currentValue, goal.unit)}.` : `No confirmed ${goal.lift} sets in saved workouts yet.`;
  const verb = progress.direction === "decrease" ? "down" : "up";
  const since = formatGoalDate(goal.startDate);
  const changeText =
    progress.changeSoFar > 0
      ? `${formatMeasurement(progress.changeSoFar, goal.unit)} ${verb} since ${since}`
      : `Started ${since}`;
  if (progress.status === "no-data") {
    return `No measurements yet · aiming for ${formatMeasurement(goal.targetValue, goal.unit)}`;
  }
  if (progress.status === "achieved") {
    return `Goal reached! ${changeText}.`;
  }
  return `${changeText} · ${formatMeasurement(progress.remaining, goal.unit)} to go`;
}

// Round in the displayed unit so small changes in pounds don't disappear.
export function formatMeasurement(value: number, unit: string, signed = false): string {
  const amount = unit === "kg" ? value * 2.20462 : unit === "cm" ? value / 2.54 : value;
  const displayUnit = unit === "kg" ? "lb" : unit === "cm" ? "in" : unit;
  const rounded = Number(amount.toFixed(1));
  const sign = !signed || rounded === 0 ? "" : rounded > 0 ? "+" : "−";
  return `${sign}${signed ? Math.abs(rounded) : rounded} ${displayUnit}`;
}

// -4 -> "−8.8 lb", 1.5 -> "+3.3 lb"
export function formatSignedMeasurement(value: number, unit: string): string {
  return formatMeasurement(value, unit, true);
}

function parseGoalDate(date: GoalDate): Date {
  // Parsed as a local date so it doesn't shift a day in US time zones.
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// "2026-09-01" -> "September 1"
export function formatGoalDate(date: GoalDate): string {
  return parseGoalDate(date).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

// "2026-09-01" -> "Sep 1"
export function formatShortGoalDate(date: GoalDate): string {
  return parseGoalDate(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
