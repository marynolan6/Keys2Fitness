import { ActionButton } from "@/components/ActionButton";
import { DayNavigator } from "@/components/DayNavigator";
import { calendarDateLabel, shiftCalendarDay } from "@/utils/calendarDate";

export function DiaryDayNavigator({ date, today, clientName, onChange }: {
  date: string; today: string; clientName?: string; onChange: (date: string) => void;
}) {
  const label = clientName ? `${clientName}\n${calendarDateLabel(date)}` : date === today ? "Today" : calendarDateLabel(date);
  return <DayNavigator label={label} onPrevious={() => onChange(shiftCalendarDay(date, -1))}
    onNext={date < today ? () => onChange(shiftCalendarDay(date, 1)) : undefined}>
    {date !== today && <ActionButton secondary label="Today" accessibilityLabel="Back to Today" onPress={() => onChange(today)} />}
  </DayNavigator>;
}
