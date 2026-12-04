import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from "react-native";

import { ActionButton } from "@/components/ActionButton";
import { actionColors, colors, layout, radii, spacing, textStyles, typography } from "@/theme";
import { calendarDateLabel, calendarMonthLabel, monthStart, shiftCalendarMonth } from "@/utils/calendarDate";
import { workoutMonth } from "@/workouts/workoutCalendar";
import type { ClientWorkoutAssignment } from "@/workouts/workoutLibraryModel";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function WorkoutMonthGrid({ month, today, assignments, onMonth, onDay }: {
  month: string; today: string; assignments: readonly ClientWorkoutAssignment[];
  onMonth: (month?: string) => void; onDay: (day: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const { fontScale } = useWindowDimensions();
  const minWidth = weekdays.length * Math.max(layout.minTouchTarget, Math.ceil(typography.label * fontScale * 2));
  const weeks = workoutMonth(assignments, month);
  const previous = shiftCalendarMonth(month, -1), next = shiftCalendarMonth(month, 1);
  useEffect(() => {
    if (!width) return;
    const column = new Date(`${today}T00:00:00Z`).getUTCDay();
    const x = month === monthStart(today) ? Math.max(0, (column + 1) * minWidth / 7 - width) : 0;
    scroller.current?.scrollTo({ x, animated: false });
  }, [width, month, minWidth, today]);
  return <View style={styles.card}>
    <View style={styles.toolbar}>
      <Text style={textStyles.section} accessibilityRole="header" accessibilityLiveRegion="polite">{calendarMonthLabel(month)}</Text>
      <View style={styles.actions}>
        <ActionButton secondary label="Previous" accessibilityLabel="Previous month" disabled={previous === month} onPress={() => onMonth(previous)} />
        <ActionButton secondary label="Next" accessibilityLabel="Next month" disabled={next === month} onPress={() => onMonth(next)} />
        {month !== monthStart(today) && <ActionButton secondary label="This month" onPress={() => onMonth()} />}
      </View>
    </View>
    {width > 0 && width < minWidth && <Text style={styles.hint}>Swipe sideways to see the full week.</Text>}
    <ScrollView ref={scroller} horizontal nestedScrollEnabled onLayout={(e) => setWidth(e.nativeEvent.layout.width)} contentContainerStyle={styles.gridContent}>
      <View style={{ width: Math.max(width, minWidth) }}>
        <View style={styles.week}>{weekdays.map((label) => <Text key={label} style={styles.weekday}>{label}</Text>)}</View>
        {weeks.map((week, index) => <View key={index} style={styles.week}>{week.map((cell, column) => {
          if (!cell) return <View key={column} style={styles.space} />;
          const current = cell.day === today;
          return <Pressable key={column} accessibilityRole="button" onPress={() => onDay(cell.day)}
            accessibilityLabel={`${calendarDateLabel(cell.day)}${current ? ", today" : ""}, ${cell.count} assigned ${cell.count === 1 ? "workout" : "workouts"}`}
            accessibilityHint="Opens this day's workout list" style={({ pressed }) => [styles.day, current && styles.today, pressed && (current ? styles.todayPressed : styles.pressed)]}>
            <Text style={[textStyles.label, current && styles.todayInk]}>{cell.number}</Text>
            <View style={[styles.marker, cell.count > 0 && (current ? styles.todayMarker : styles.assignedMarker)]} />
          </Pressable>;
        })}</View>)}
      </View>
    </ScrollView>
    <View style={styles.legend}><View style={[styles.marker, styles.assignedMarker]} /><Text style={textStyles.meta}>Scheduled workout</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.card, paddingVertical: spacing.md, gap: spacing.sm },
  toolbar: { paddingHorizontal: spacing.md, gap: spacing.sm },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  hint: { ...textStyles.meta, marginHorizontal: spacing.md },
  gridContent: { flexGrow: 1 },
  week: { flexDirection: "row" }, weekday: { ...textStyles.meta, width: `${100 / 7}%`, textAlign: "center", paddingVertical: spacing.xs },
  space: { width: `${100 / 7}%` }, day: { width: `${100 / 7}%`, alignItems: "center", justifyContent: "center", minHeight: layout.minTouchTarget,
    paddingVertical: spacing.xs, borderRadius: radii.control, gap: spacing.xs },
  today: { backgroundColor: actionColors.primary.fill }, todayInk: { color: actionColors.primary.ink },
  pressed: { backgroundColor: actionColors.secondary.fill }, todayPressed: { backgroundColor: actionColors.primary.pressed },
  marker: { height: spacing.xs, width: spacing.md, borderRadius: spacing.xs },
  assignedMarker: { backgroundColor: colors.primaryDeep }, todayMarker: { backgroundColor: actionColors.primary.ink },
  legend: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginHorizontal: spacing.md },
});
