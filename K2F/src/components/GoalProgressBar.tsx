import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useProgressMotion } from "@/components/Motion";

import { formatMeasurement } from "@/goals/goal";
import { colors, isCompactLayout, spacing, typography } from "@/theme";

const MARKER_SIZE = spacing.md;

type GoalProgressBarProps = {
  // 0–1
  fraction: number;
  percent: number;
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  // Colors the bar as complete.
  achieved?: boolean;
};

export function GoalProgressBar({
  fraction,
  percent,
  startValue,
  currentValue,
  targetValue,
  unit,
  achieved = false,
}: GoalProgressBarProps) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const position = useProgressMotion(fraction * 100);
  const current = formatMeasurement(currentValue, unit);
  const target = formatMeasurement(targetValue, unit);

  return (
    <View>
      <View
        style={styles.barArea}
        accessible accessibilityRole="progressbar"
        accessibilityLabel={`Goal progress: ${current} now, target ${target}`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% of goal reached`}
      >
        <View style={styles.track}>
          <Animated.View style={[styles.fill, achieved && styles.achievedFill, position]} />
        </View>
        <View style={[styles.marker, styles.targetMarker, achieved && styles.targetMarkerAchieved]} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, position]}>
          <View style={[styles.marker, styles.currentMarker, achieved && styles.achievedFill]} />
        </Animated.View>
      </View>

      <View style={[styles.legend, compact && styles.compactLegend]}>
        <Text style={styles.startText}>Start {formatMeasurement(startValue, unit)}</Text>
        <View style={styles.legendRight}>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, styles.currentSwatch, achieved && styles.achievedFill]} />
            <Text style={styles.currentText}>Now {current}</Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendSwatch, styles.targetSwatch, achieved && styles.targetMarkerAchieved]}
            />
            <Text style={[styles.targetText, achieved && styles.achievedText]}>
              Target {target}
              {achieved ? " ✓" : ""}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Horizontal padding keeps the markers inside the card at 0% and 100%.
  barArea: {
    height: MARKER_SIZE,
    justifyContent: "center",
    marginHorizontal: MARKER_SIZE / 2,
    marginTop: spacing.md,
  },
  track: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 5,
    height: 10,
    overflow: "hidden",
  },
  fill: {
    backgroundColor: colors.primary,
    height: "100%",
  },
  marker: {
    left: "100%",
    borderRadius: MARKER_SIZE / 2,
    height: MARKER_SIZE,
    marginLeft: -MARKER_SIZE / 2,
    position: "absolute",
    width: MARKER_SIZE,
  },
  currentMarker: {
    backgroundColor: colors.primary,
    borderColor: colors.surface,
    borderWidth: 3,
  },
  targetMarker: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryDark,
    borderWidth: 3,
  },
  legend: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  compactLegend: { flexDirection: "column", gap: spacing.sm },
  legendRight: {
    alignItems: "flex-end",
    gap: spacing.xs,
  },
  legendItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  legendSwatch: {
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  currentSwatch: {
    backgroundColor: colors.primary,
  },
  targetSwatch: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryDark,
    borderWidth: 2,
  },
  startText: {
    color: colors.textMuted,
    fontSize: typography.label,
  },
  currentText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "700",
  },
  achievedFill: {
    backgroundColor: colors.achieved,
  },
  targetMarkerAchieved: {
    backgroundColor: colors.achieved,
    borderColor: colors.achieved,
  },
  achievedText: {
    color: colors.achieved,
  },
  targetText: {
    color: colors.primaryDark,
    fontSize: typography.label,
    fontWeight: "700",
  },
});
