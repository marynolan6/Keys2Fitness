import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { GoalRings } from "@/components/GoalRings";
import { formatMeasurement } from "@/goals/goal";
import { colors, isCompactLayout, radii, spacing, textStyles } from "@/theme";

type GoalProgressRingProps = {
  fraction: number;
  percent: number;
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  achieved?: boolean;
};

// Keep the circular goal detail independent of the compact Home progress bar.
export function GoalProgressRing({
  fraction,
  percent,
  startValue,
  currentValue,
  targetValue,
  unit,
  achieved = false,
}: GoalProgressRingProps) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const current = formatMeasurement(currentValue, unit);
  const target = formatMeasurement(targetValue, unit);

  return (
    <View style={styles.group}>
      <View accessible accessibilityRole="progressbar"
        accessibilityLabel={`Goal progress: ${current} now, target ${target}`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% of goal reached`}>
        <GoalRings rings={[{ id: "goal", fraction, percent, achieved, color: achieved ? colors.achieved : colors.primaryDark }]} />
      </View>
      <View style={[styles.legend, compact && styles.compactLegend]}>
        <View style={styles.stat}>
          <Text style={textStyles.meta}>Start</Text>
          <Text style={textStyles.label}>{formatMeasurement(startValue, unit)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={textStyles.meta}>Now</Text>
          <Text style={textStyles.label}>{current}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={textStyles.meta}>Target</Text>
          <Text style={[textStyles.label, achieved && styles.achieved]}>{target}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm, marginTop: spacing.sm },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  compactLegend: { flexDirection: "column" },
  stat: { flexGrow: 1, flexShrink: 1, minWidth: 0, padding: spacing.sm,
    backgroundColor: colors.surfaceMuted, borderRadius: radii.control, gap: spacing.xs },
  achieved: { color: colors.achievedDeep },
});
