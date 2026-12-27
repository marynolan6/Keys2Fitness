import type { GoalDate } from "@/goals/goal";

export const CHECK_IN_MEASUREMENTS = [
  { key: "waistIn", sampleKey: "waistCm", label: "Waist" },
  { key: "hipsIn", sampleKey: "hipsCm", label: "Hips" },
  { key: "armIn", sampleKey: "armCm", label: "Arm" },
] as const;

export type BodyMeasurementKey = (typeof CHECK_IN_MEASUREMENTS)[number]["sampleKey"];
export type CheckInMeasurementKey = (typeof CHECK_IN_MEASUREMENTS)[number]["key"];
export type CheckInMeasurements = Partial<Record<CheckInMeasurementKey, number>>;

export type CheckIn = {
  id: string;
  date: GoalDate;
  weightKg: number;
  // Body measurements are optional; most check-ins only record weight.
  measurements?: Partial<Record<BodyMeasurementKey, number>>;
  // Retain the entered units for editing. The original metric fixtures have no imperial input.
  entered?: { weightLb: number; measurementsIn: CheckInMeasurements };
  note?: string;
};

export type MeasurementReading = {
  key: BodyMeasurementKey;
  label: string;
  value: number;
  // Change since the most recent earlier check-in that recorded this measurement.
  change: number | null;
};

export type CheckInRow = {
  checkIn: CheckIn;
  isLatest: boolean;
  isFirst: boolean;
  // Change since the previous check-in; `null` for the first one.
  weightChange: number | null;
  measurements: MeasurementReading[];
};

export type CheckInMonth = {
  // e.g. "October 2026"
  title: string;
  rows: CheckInRow[];
};

// Check-ins are appended. Within a day the last addition is newest, regardless of its ID.
export function sortCheckInsNewestFirst(checkIns: readonly CheckIn[]): CheckIn[] {
  return [...checkIns].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

export function buildCheckInRows(checkIns: readonly CheckIn[]): CheckInRow[] {
  const newestFirst = sortCheckInsNewestFirst(checkIns);
  const rows: CheckInRow[] = [];
  const last: CheckIn["measurements"] = {};
  // Work forward in time so a skipped measurement still has its last recorded value.
  for (let index = newestFirst.length - 1; index >= 0; index--) {
    const checkIn = newestFirst[index];
    const previous = newestFirst[index + 1];
    const measurements: MeasurementReading[] = [];
    for (const { sampleKey: key, label } of CHECK_IN_MEASUREMENTS) {
      const value = checkIn.measurements?.[key];
      if (value === undefined) continue;
      const earlier = last[key];
      measurements.push({ key, label, value, change: earlier === undefined ? null : value - earlier });
      last[key] = value;
    }

    rows.push({
      checkIn,
      isLatest: index === 0,
      isFirst: previous === undefined,
      weightChange: previous ? checkIn.weightKg - previous.weightKg : null,
      measurements,
    });
  }
  return rows.reverse();
}

const monthTitle = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export function groupCheckInsByMonth(rows: CheckInRow[]): CheckInMonth[] {
  const months: CheckInMonth[] = [];
  for (const row of rows) {
    const date = row.checkIn.date;
    const current = months[months.length - 1];
    if (current && current.rows[0].checkIn.date.slice(0, 7) === date.slice(0, 7)) current.rows.push(row);
    else months.push({ title: monthTitle.format(new Date(date)), rows: [row] });
  }
  return months;
}
