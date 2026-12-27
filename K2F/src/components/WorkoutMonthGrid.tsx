import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";

import { ActionButton, ActionRow } from "@/components/ActionButton";
import { cardSurface } from "@/surfaces";
import { actionColors, colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";
import { calendarDateLabel, calendarMonthLabel, monthStart, shiftCalendarMonth } from "@/utils/calendarDate";
import { workoutMonth } from "@/workouts/workoutCalendar";
import type { ClientWorkoutAssignment } from "@/workouts/workoutLibraryModel";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function WorkoutMonthGrid({ month, today, assignments, onMonth, onDay }: {
  month: string; today: string; assignments: readonly ClientWorkoutAssignment[];
  onMonth: (month?: string) => void; onDay: (day: string) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const weeks = workoutMonth(assignments, month);
  const previous = shiftCalendarMonth(month, -1), next = shiftCalendarMonth(month, 1);
  return <View style={styles.card}>
    <View style={styles.toolbar}>
      <Text style={textStyles.section} accessibilityRole="header" accessibilityLiveRegion="polite">{calendarMonthLabel(month)}</Text>
      <ActionRow>
        <ActionButton secondary label="Previous" accessibilityLabel="Previous month" disabled={previous === month} onPress={() => onMonth(previous)} />
        <ActionButton secondary label="Next" accessibilityLabel="Next month" disabled={next === month} onPress={() => onMonth(next)} />
        {month !== monthStart(today) && <ActionButton secondary label="This month" onPress={() => onMonth()} />}
      </ActionRow>
    </View>
    <View style={styles.grid}>
      {!compact && weekdays.map(label => <Text key={label} style={styles.weekday}>{label}</Text>)}
      {weeks.map(week => week.map((cell, column) => {
        if (!cell) return compact ? null : <View key={column} style={styles.space} />;
        const current = cell.day === today;
        return <PulsePressable key={cell.day} pressColor={current ? actionColors.primary.pressed : undefined} onPress={() => onDay(cell.day)}
          accessibilityLabel={`${calendarDateLabel(cell.day)}${current ? ", today" : ""}, ${cell.count} assigned ${cell.count === 1 ? "workout" : "workouts"}`}
          accessibilityHint="Opens this day's workout list" style={[styles.day, compact && styles.compactDay, current && styles.today]}>
          {compact && <Text numberOfLines={1} style={[textStyles.meta, current && styles.todayInk]}>{weekdays[column]}</Text>}
          <Text numberOfLines={1} style={[textStyles.label, current && styles.todayInk]}>{cell.number}</Text>
          <View style={[styles.marker, cell.count > 0 && (current ? styles.todayMarker : styles.assignedMarker)]} />
        </PulsePressable>;
      }))}
    </View>
    <View style={styles.legend}><View style={[styles.marker, styles.assignedMarker]} /><Text style={styles.legendText}>Scheduled workout</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  card: { ...cardSurface, paddingVertical: spacing.md, gap: spacing.sm },
  toolbar: { paddingHorizontal: spacing.md, gap: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { ...textStyles.meta, width: `${100 / 7}%`, textAlign: "center", paddingVertical: spacing.xs },
  space: { width: `${100 / 7}%` }, day: { width: `${100 / 7}%`, alignItems: "center", justifyContent: "center", minHeight: layout.minTouchTarget,
    paddingVertical: spacing.xs, borderRadius: radii.control, gap: spacing.xs },
  compactDay: { width: "25%" },
  today: { backgroundColor: actionColors.primary.fill }, todayInk: { color: actionColors.primary.ink },
  marker: { height: spacing.xs, width: spacing.md, borderRadius: spacing.xs },
  assignedMarker: { backgroundColor: colors.primaryDeep }, todayMarker: { backgroundColor: actionColors.primary.ink },
  legend: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginHorizontal: spacing.md },
  legendText: { ...textStyles.meta, flexShrink: 1 },
});
