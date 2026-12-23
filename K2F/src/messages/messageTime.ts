import { localDateString, shiftCalendarDay } from "../utils/calendarDate";

const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// Compare local calendar days: last night's message may be only minutes old.
export function formatMessageTimestamp(createdAt: string, today: string, preview = false): string {
  const date = new Date(createdAt);
  const day = localDateString(date);
  if (day === today) return time.format(date);
  const label = day === shiftCalendarDay(today, -1) ? "Yesterday"
    : day < today && day >= shiftCalendarDay(today, -6) ? weekday.format(date)
    : preview && day.slice(0, 4) === today.slice(0, 4) ? shortDate.format(date)
    : date.toLocaleDateString("en-US");
  return preview ? label : `${label}, ${time.format(date)}`;
}

export function startsMessageGroup(createdAt: string, previous?: string) {
  if (!previous) return true;
  const current = new Date(createdAt), prior = new Date(previous);
  return current.getTime() - prior.getTime() > 30 * 60_000 || localDateString(current) !== localDateString(prior);
}
