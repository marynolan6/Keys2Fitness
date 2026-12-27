import { CHECK_IN_MEASUREMENTS, type CheckIn, type CheckInMeasurementKey, type CheckInMeasurements } from "./checkIn";
import { isCalendarDate } from "../utils/calendarDate";
export { CHECK_IN_MEASUREMENTS, type CheckInMeasurementKey, type CheckInMeasurements } from "./checkIn";
export { isCalendarDate, localDateString } from "../utils/calendarDate";

// Raw text from the form inputs.
export type CheckInDraft = { date: string; weight: string } & Record<CheckInMeasurementKey, string>;
export type CheckInField = keyof CheckInDraft;

export type CheckInValues = { date: string; weightLb: number; measurementsIn: CheckInMeasurements };

export type CheckInValidation =
  | { ok: true; values: CheckInValues }
  | { ok: false; errors: Partial<Record<CheckInField, string>> };

const MAX_WEIGHT_LB = 1000;
const MAX_MEASUREMENT_IN = 100;

export function emptyCheckInDraft(date: string): CheckInDraft {
  return { date, weight: "", waistIn: "", hipsIn: "", armIn: "" };
}

export function draftFromCheckIn(date: string, weightLb: number, measurementsIn: CheckInMeasurements = {}): CheckInDraft {
  const draft = { ...emptyCheckInDraft(date), weight: String(weightLb) };
  for (const { key } of CHECK_IN_MEASUREMENTS) {
    const value = measurementsIn[key];
    if (value !== undefined) draft[key] = String(value);
  }
  return draft;
}

// `today` is the device's local "YYYY-MM-DD"; ISO dates compare correctly as strings.
export function validateCheckIn(draft: CheckInDraft, today: string): CheckInValidation {
  const errors: Partial<Record<CheckInField, string>> = {};

  const date = draft.date.trim();
  if (!isCalendarDate(date)) errors.date = "Enter the date as YYYY-MM-DD, for example 2026-11-25.";
  else if (date > today) errors.date = "The check-in date can't be in the future.";

  const weight = parseAmount(draft.weight, "Weight", "lb", MAX_WEIGHT_LB);
  if ("error" in weight) errors.weight = weight.error;

  const measurementsIn: CheckInMeasurements = {};
  for (const { key, label } of CHECK_IN_MEASUREMENTS) {
    if (!draft[key].trim()) continue;
    const measurement = parseAmount(draft[key], label, "in", MAX_MEASUREMENT_IN);
    if ("error" in measurement) errors[key] = measurement.error;
    else measurementsIn[key] = measurement.value;
  }

  if ("error" in weight || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, values: { date, weightLb: weight.value, measurementsIn } };
}

// Plain decimals only: Number() would also accept "0x10", "1e2" and "Infinity".
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)$/;

export function parseAmount(text: string, label: string, unit: string, max: number): { value: number } | { error: string } {
  const trimmed = text.trim();
  if (!trimmed) return { error: `Enter ${label.toLowerCase()} in ${unit}.` };
  if (!DECIMAL.test(trimmed)) return { error: `${label} must be a number, like 32.5.` };
  const value = Number(trimmed);
  if (value < 0) return { error: `${label} can't be negative.` };
  if (value === 0) return { error: `${label} must be more than 0 ${unit}.` };
  if (value > max) return { error: `${label} must be ${max.toLocaleString("en-US")} ${unit} or less.` };
  return { value };
}

export type StoredCheckIn = CheckInValues & { id: string };

// Firestore data is not trusted: an entry with an unusable date or weight is left out of the history,
// and an unusable measurement is dropped from its entry.
export function readStoredCheckIn(id: string, data: Record<string, unknown>): StoredCheckIn | null {
  const { date, weightLb, measurementsIn } = data;
  if (typeof date !== "string" || !isCalendarDate(date) || !isValidAmount(weightLb, MAX_WEIGHT_LB)) return null;

  const measurements: CheckInMeasurements = {};
  if (typeof measurementsIn === "object" && measurementsIn !== null) {
    for (const { key } of CHECK_IN_MEASUREMENTS) {
      const value = (measurementsIn as Record<string, unknown>)[key];
      if (isValidAmount(value, MAX_MEASUREMENT_IN)) measurements[key] = value;
    }
  }
  return { id, date, weightLb, measurementsIn: measurements };
}

function isValidAmount(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= max;
}

// Sample check-ins are stored in kg and cm; the form works in lb and inches.
const LB_PER_KG = 2.20462;
const CM_PER_IN = 2.54;

export function draftFromSampleCheckIn(checkIn: CheckIn): CheckInDraft {
  if (checkIn.entered) return draftFromCheckIn(checkIn.date, checkIn.entered.weightLb, checkIn.entered.measurementsIn);
  const measurementsIn: CheckInMeasurements = {};
  for (const { key, sampleKey } of CHECK_IN_MEASUREMENTS) {
    const cm = checkIn.measurements?.[sampleKey];
    if (cm !== undefined) measurementsIn[key] = Number((cm / CM_PER_IN).toFixed(1));
  }
  return draftFromCheckIn(checkIn.date, Number((checkIn.weightKg * LB_PER_KG).toFixed(1)), measurementsIn);
}

// Form values as a sample check-in's date, weight and measurements (no id or note).
export function sampleCheckInFromValues({ date, weightLb, measurementsIn }: CheckInValues): Omit<CheckIn, "id"> {
  const measurements: CheckIn["measurements"] = {};
  for (const { key, sampleKey } of CHECK_IN_MEASUREMENTS) {
    const inches = measurementsIn[key];
    if (inches !== undefined) measurements[sampleKey] = inches * CM_PER_IN;
  }
  return { date, weightKg: weightLb / LB_PER_KG, entered: { weightLb, measurementsIn: { ...measurementsIn } },
    ...(Object.keys(measurements).length > 0 && { measurements }) };
}

// Editing the date or a single field must not round the other readings through the display units.
export function applyToSampleCheckIn(checkIn: CheckIn, values: CheckInValues): CheckIn {
  const { measurements, ...rest } = checkIn;
  const next = sampleCheckInFromValues(values);
  const initial = draftFromSampleCheckIn(checkIn);
  if (values.weightLb === Number(initial.weight)) next.weightKg = checkIn.weightKg;
  for (const { key, sampleKey } of CHECK_IN_MEASUREMENTS) {
    if (next.measurements && measurements?.[sampleKey] !== undefined && values.measurementsIn[key] === Number(initial[key])) {
      next.measurements[sampleKey] = measurements[sampleKey];
    }
  }
  return { ...rest, ...next };
}
