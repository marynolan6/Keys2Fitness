import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useProgressMotion } from "@/components/Motion";
import { cardSurface } from "@/surfaces";
import { colors, radii, spacing, textStyles, typography } from "@/theme";
import type { getWorkoutProgress } from "@/workouts/workoutProgress";

export function WorkoutProgressIndicator({ progress }: { progress: ReturnType<typeof getWorkoutProgress> }) {
  const { completed, total, remaining, percentage, isComplete } = progress;
  const fill = useProgressMotion(percentage);
  const text = total === 0 ? "No exercises assigned"
    : `${completed} of ${total} ${total === 1 ? "exercise" : "exercises"} complete · ${remaining} remaining`;
  return <View style={styles.card}>
    <View style={styles.header}>
      <Text accessibilityLiveRegion="polite" style={styles.summary}>{text}</Text>
      <Text style={[styles.percent, isComplete && styles.complete]}>{percentage}%</Text>
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel="Workout progress"
      accessibilityValue={{ min: 0, max: 100, now: percentage, text }} style={styles.track}>
      <Animated.View style={[styles.fill, isComplete && styles.completeFill, fill]} />
    </View>
    {isComplete && <Text style={styles.completeText}>All exercises complete</Text>}
  </View>;
}

const styles = StyleSheet.create({
  card: { ...cardSurface, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  header: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  summary: { flex: 1, color: colors.text, fontSize: typography.label },
  percent: { ...textStyles.label, color: colors.primaryDeep, fontVariant: ["tabular-nums"] },
  track: { height: spacing.sm, borderRadius: radii.control, backgroundColor: colors.surfaceMuted, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primaryDark, borderRadius: radii.control },
  complete: { color: colors.achieved },
  completeFill: { backgroundColor: colors.achieved },
  completeText: textStyles.label,
});
