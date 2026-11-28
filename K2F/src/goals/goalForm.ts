import { sortCheckInsNewestFirst, type CheckIn } from "../checkins/checkIn";
import { isCalendarDate, parseAmount } from "../checkins/checkInForm";
import { formatMeasurement, type FitnessGoal, type GoalDate, type GoalEntry, type GoalType } from "./goal";

type GoalTypeInfo = {
  type: GoalType;
  label: string;
  metricLabel: string;
  // Stored unit, and the imperial unit shown and typed in the form.
  unit: "kg" | "cm";
  displayUnit: "lb" | "in";
  // Largest target accepted, in the display unit.
  max: number;
  read: (checkIn: CheckIn) => number | undefined;
};

export const GOAL_TYPES: readonly GoalTypeInfo[] = [
  { type: "weight", label: "Weight", metricLabel: "Current weight", unit: "kg", displayUnit: "lb", max: 1000, read: (c) => c.weightKg },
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
const toInput = (value: number, unit: "kg" | "cm") => (unit === "kg" ? value * LB_PER_KG : value / CM_PER_IN)
  .toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 15 });
const toStored = (value: number, unit: "kg" | "cm") => (unit === "kg" ? value / LB_PER_KG : value * CM_PER_IN);

// Raw text from the goal form.
export type GoalDraft = { type: GoalType; targetValue: string; targetDate: string };
export type GoalField = "targetValue" | "targetDate";
export type GoalValues = { type: GoalType; targetValue: number; targetDate: GoalDate }; // targetValue in the stored unit

export type GoalValidation =
  | { ok: true; values: GoalValues }
  | { ok: false; errors: Partial<Record<GoalField, string>> };

export function emptyGoalDraft(): GoalDraft {
  return { type: "weight", targetValue: "", targetDate: "" };
}

export function draftFromGoal(goal: FitnessGoal): GoalDraft {
  const { unit } = goalTypeInfo(goal.type);
  return { type: goal.type, targetValue: toInput(goal.targetValue, unit), targetDate: goal.targetDate };
}

// `today` is the device's local "YYYY-MM-DD"; ISO dates compare correctly as strings.
export function validateGoal(draft: GoalDraft, today: string): GoalValidation {
  const info = goalTypeInfo(draft.type);
  const errors: Partial<Record<GoalField, string>> = {};

  const target = parseAmount(draft.targetValue, `Target ${info.label.toLowerCase()}`, info.displayUnit, info.max);
  if ("error" in target) errors.targetValue = target.error;

  const targetDate = draft.targetDate.trim();
  if (!isCalendarDate(targetDate)) errors.targetDate = "Enter the target date as YYYY-MM-DD, for example 2026-12-31.";
  else if (targetDate < today) errors.targetDate = "The target date can't be in the past.";

  if ("error" in target || errors.targetDate) return { ok: false, errors };
  return { ok: true, values: { type: draft.type, targetValue: toStored(target.value, info.unit), targetDate } };
}

export function goalEntries(type: GoalType, checkIns: readonly CheckIn[]): GoalEntry[] {
  const { read } = goalTypeInfo(type);
  return sortCheckInsNewestFirst(checkIns).flatMap((checkIn) => {
    const value = read(checkIn);
    return value === undefined ? [] : [{ date: checkIn.date, value }];
  });
}

// A new goal starts from the latest recorded value of its type. Editing keeps the starting
// point unless the type changes, so progress so far isn't reset by moving the target.
export function buildGoal(
  id: string,
  values: GoalValues,
  checkIns: readonly CheckIn[],
  today: GoalDate,
  previous?: FitnessGoal,
): FitnessGoal {
  const info = goalTypeInfo(values.type);
  const entries = goalEntries(values.type, checkIns);
  const keepStart = previous?.type === values.type;
  if (keepStart && values.targetValue === toStored(Number(toInput(previous.targetValue, info.unit)), info.unit)) {
    return { ...previous, targetDate: values.targetDate, entries };
  }
  const latest = entries[0];

  return {
    id,
    type: values.type,
    title: `${info.label} to ${formatMeasurement(values.targetValue, info.unit)}`,
    metricLabel: info.metricLabel,
    unit: info.unit,
    // With nothing recorded yet, the next relevant check-in becomes the starting point.
    startValue: keepStart ? previous.startValue : (latest?.value ?? null),
    targetValue: values.targetValue,
    startDate: keepStart ? previous.startDate : (latest?.date ?? today),
    targetDate: values.targetDate,
    entries,
  };
}
