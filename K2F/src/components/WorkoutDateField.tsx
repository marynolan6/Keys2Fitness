import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Platform, Text, View } from "react-native";

import { ActionButton } from "@/components/ActionButton";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { colors, layout, radii, spacing, typography } from "@/theme";
import { calendarDateLabel, isCalendarDate, localDateString } from "@/utils/calendarDate";

export function CalendarDayPicker({ value, onChange, disabled = false }: {
  value: string; onChange: (day: string) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === "web") return <input type="date" aria-label="Choose calendar date" value={value} disabled={disabled}
    style={{ minHeight: layout.minTouchTarget, maxWidth: "100%", boxSizing: "border-box", padding: spacing.sm,
      border: `1px solid ${colors.controlBorder}`, borderRadius: radii.control, backgroundColor: colors.surface, color: colors.text, fontSize: typography.body }}
    onChange={(event) => { const day = event.currentTarget.value; if (isCalendarDate(day)) onChange(day); }} />;
  return <>
    <ActionButton label="Choose date" secondary expanded={open} disabled={disabled} onPress={() => setOpen(!open)} />
    {open && !disabled && <DateTimePicker mode="date" value={new Date(`${value}T12:00:00`)} themeVariant="light" accentColor={colors.primaryDeep}
      display={Platform.OS === "ios" ? "inline" : "default"} onDismiss={() => setOpen(false)}
      onValueChange={(_, date) => { setOpen(false); onChange(localDateString(date)); }} />}
  </>;
}

export function WorkoutDateField({ value, onChange, disabled }: {
  value?: string; onChange: (day: string | undefined) => void; disabled?: boolean;
}) {
  const today = localDateString();
  return <View style={styles.field}>
    <Text accessibilityLiveRegion="polite" style={styles.label}>Workout date: {value ? calendarDateLabel(value) : "Not scheduled"}</Text>
    <CalendarDayPicker value={value ?? today} onChange={onChange} disabled={disabled} />
    <View style={styles.actions}>
      {value !== today && <ActionButton label="Use today" secondary disabled={disabled} onPress={() => onChange(today)} />}
      {value && <ActionButton label="Clear date" secondary disabled={disabled} onPress={() => onChange(undefined)} />}
    </View>
  </View>;
}
