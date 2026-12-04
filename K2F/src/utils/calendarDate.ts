// Calendar dates are civil days, not instants. UTC is only used for day arithmetic and display.
export function isCalendarDate(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const time = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
}

export function localDateString(date = new Date()): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function shiftCalendarDay(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  const next = date.toISOString().split("T")[0];
  return isCalendarDate(next) ? next : day;
}

const formatter = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const calendarDateLabel = (day: string): string => formatter.format(new Date(`${day}T00:00:00Z`));

export const monthStart = (day: string) => `${day.slice(0, 7)}-01`;
const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
export const calendarMonthLabel = (day: string) => monthFormatter.format(new Date(`${monthStart(day)}T00:00:00Z`));

export function shiftCalendarMonth(day: string, months: number): string {
  const first = monthStart(day);
  const date = new Date(`${first}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  const next = date.toISOString().split("T")[0];
  return isCalendarDate(next) ? next : first;
}
