import { sortCheckInsNewestFirst, type CheckIn } from "../checkins/checkIn";
import { isCalendarDate, parseAmount } from "../checkins/checkInForm";
import { exerciseKey } from "../workouts/coachTips";
import { liftCatalog } from "../workouts/exerciseCatalog";
import { bestLiftEntry, formatMeasurement, type FitnessGoal, type GoalDate, type GoalEntry, type GoalMetric, type GoalType } from "./goal";
import type { LiftRecords } from "./liftRecords";

type GoalTypeInfo = {
  type: GoalType;
  label: string;
  metricLabel: string;
  // Stored unit, and the imperial unit shown and typed in the form.
  unit: "kg" | "cm" | "lb";
  displayUnit: "lb" | "in";
  // Largest target accepted, in the display unit.
  max: number;
  read?: (checkIn: CheckIn) => number | undefined;
};

export const GOAL_TYPES: readonly GoalTypeInfo[] = [
  { type: "weight", label: "Weight", metricLabel: "Current weight", unit: "kg", displayUnit: "lb", max: 1000, read: (c) => c.weightKg },
  { type: "lift-pr", label: "Lift PR", metricLabel: "Best confirmed lift", unit: "lb", displayUnit: "lb", max: 2000 },
  { type: "waist", label: "Waist", metricLabel: "Current waist", unit: "cm", displayUnit: "in", max: 100, read: (c) => c.measurements?.waistCm },
  { type: "hips", label: "Hips", metricLabel: "Current hips", unit: "cm", displayUnit: "in", max: 100, read: (c) => c.measurements?.hipsCm },
  { type: "arm", label: "Arm", metricLabel: "Current arm", unit: "cm", displayUnit: "in", max: 100, read: (c) => c.measurements?.armCm },
];

export function goalTypeInfo(type: GoalType): GoalTypeInfo {
  return GOAL_TYPES.find((info) => info.type === type) ?? GOAL_TYPES[0];
}

const LB_PER_KG = 2.20462;
const CM_PER_IN = 2.54;
// Cards round to tenths; the editor must keep the target the client entered.
const toInput = (value: number, unit: GoalTypeInfo["unit"]) => (unit === "kg" ? value * LB_PER_KG : unit === "cm" ? value / CM_PER_IN : value)
  .toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 15 });
const toStored = (value: number, unit: GoalTypeInfo["unit"]) => (unit === "kg" ? value / LB_PER_KG : unit === "cm" ? value * CM_PER_IN : value);

// Raw text from the goal form.
export type GoalDraft = { type: GoalType; lift?: string; targetValue: string; targetDate: string };
export type GoalField = "targetValue" | "targetDate" | "lift";
export type GoalValues = GoalMetric & { targetValue: number; targetDate: GoalDate };

export type GoalValidation =
  | { ok: true; values: GoalValues }
  | { ok: false; errors: Partial<Record<GoalField, string>> };

export function emptyGoalDraft(): GoalDraft {
  return { type: "weight", targetValue: "", targetDate: "" };
}

export function draftFromGoal(goal: FitnessGoal): GoalDraft {
  const { unit } = goalTypeInfo(goal.type);
  return { type: goal.type, ...(goal.type === "lift-pr" && { lift: goal.lift }), targetValue: toInput(goal.targetValue, unit), targetDate: goal.targetDate };
}

// `today` is the device's local "YYYY-MM-DD"; ISO dates compare correctly as strings.
export function validateGoal(draft: GoalDraft, today: string, records?: LiftRecords, previous?: FitnessGoal): GoalValidation {
  const info = goalTypeInfo(draft.type);
  const errors: Partial<Record<GoalField, string>> = {};

  const target = parseAmount(draft.targetValue, `Target ${info.label.toLowerCase()}`, info.displayUnit, info.max);
  if ("error" in target) errors.targetValue = target.error;
  if (draft.type === "lift-pr") {
    if (!draft.lift || !liftCatalog.some(({ name }) => name === draft.lift)) errors.lift = "Choose a lift for your PR.";
    else if (!records) errors.lift = "Workout history is unavailable. Try again after it loads.";
    else if ("value" in target) {
      const best = bestLiftEntry(records.get(exerciseKey(draft.lift)) ?? []);
      const unchanged = previous?.type === "lift-pr" && previous.lift === draft.lift && previous.targetValue === target.value;
      if (best && target.value <= best.value && !unchanged) errors.targetValue = `Your best is ${best.value} lb. Set a higher PR target.`;
    }
  }

  const targetDate = draft.targetDate.trim();
  if (!isCalendarDate(targetDate)) errors.targetDate = "Enter the target date as YYYY-MM-DD, for example 2026-12-31.";
  else if (targetDate < today) errors.targetDate = "The target date can't be in the past.";

  if ("error" in target || Object.keys(errors).length) return { ok: false, errors };
  const metric: GoalMetric = draft.type === "lift-pr" ? { type: draft.type, lift: draft.lift! } : { type: draft.type };
  return { ok: true, values: { ...metric, targetValue: toStored(target.value, info.unit), targetDate } };
}

export function goalEntries(type: GoalType, checkIns: readonly CheckIn[]): GoalEntry[] {
  const { read } = goalTypeInfo(type);
  if (!read) return [];
  return sortCheckInsNewestFirst(checkIns).flatMap((checkIn) => {
    const value = read(checkIn);
    return value === undefined ? [] : [{ date: checkIn.date, value }];
  });
}

export function goalReadings(metric: GoalMetric, checkIns: readonly CheckIn[], records?: LiftRecords) {
  return metric.type === "lift-pr" ? records?.get(exerciseKey(metric.lift)) ?? [] : goalEntries(metric.type, checkIns);
}

// Moving the target keeps progress. Changing the metric or lift takes a new baseline.
export function buildGoal(
  id: string,
  values: GoalValues,
  checkIns: readonly CheckIn[],
  today: GoalDate,
  previous?: FitnessGoal,
  records?: LiftRecords,
): FitnessGoal {
  const info = goalTypeInfo(values.type);
  const entries = goalReadings(values, checkIns, records);
  const keepStart = previous?.type === values.type && (values.type !== "lift-pr" || (previous.type === "lift-pr" && previous.lift === values.lift));
  if (keepStart && values.targetValue === toStored(Number(toInput(previous.targetValue, info.unit)), info.unit)) {
    return { ...previous, targetDate: values.targetDate, entries };
  }
  const baseline = values.type === "lift-pr" ? bestLiftEntry(entries) : entries[0];

  return {
    id,
    ...values,
    title: values.type === "lift-pr" ? `${values.lift} PR: ${formatMeasurement(values.targetValue, info.unit)}` : `${info.label} to ${formatMeasurement(values.targetValue, info.unit)}`,
    metricLabel: info.metricLabel,
    unit: info.unit,
    startValue: keepStart ? previous.startValue : (baseline?.value ?? null),
    startDate: keepStart ? previous.startDate : (baseline?.date ?? today),
    entries,
  };
}
