import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { ActionButton } from "@/components/ActionButton";

import { GoalProgressBar } from "@/components/GoalProgressBar";
import { GoalAchievedBanner, GoalNoDataNotice } from "@/components/GoalStatusBanner";
import {
  describeGoalProgress,
  FitnessGoal,
  formatGoalDate,
  formatMeasurement,
  formatShortGoalDate,
  getGoalProgress,
} from "@/goals/goal";
import { card } from "@/surfaces";
import { colors, isCompactLayout, layout, spacing, textStyles, typography } from "@/theme";

type CurrentGoalCardProps = {
  goal: FitnessGoal | null;
  recordsUnavailable: boolean;
  onViewProgress: () => void;
  onMessageCoach: () => void;
};

export function CurrentGoalCard({
  goal,
  recordsUnavailable,
  onViewProgress,
  onMessageCoach,
}: CurrentGoalCardProps) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  if (!goal) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your current goal</Text>
        <Text style={styles.emptyTitle}>No active goal yet</Text>
        <Text style={styles.emptyBody}>
          Add one from the Progress tab, or message your coach to plan it together.
        </Text>
        <ActionButton secondary style={styles.emptyButton} label="Message your coach" onPress={onMessageCoach} />
      </View>
    );
  }

  const progress = getGoalProgress(goal);
  const achieved = progress.status === "achieved";

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, compact && styles.compactRow]}>
        <Text style={styles.cardTitle}>Your current goal</Text>
        <PulsePressable
          accessibilityRole="link"
          onPress={onViewProgress}
          style={styles.viewProgress}
        >
          <Text numberOfLines={1} style={styles.link}>View progress</Text>
        </PulsePressable>
      </View>

      <Text style={styles.goalTitle}>{goal.title}</Text>

      {recordsUnavailable ? <Text style={styles.summary}>Workout history is unavailable. Open Progress to check your saved sets.</Text> : progress.status === "no-data" ? (
        <>
          <View style={[styles.statsRow, compact && styles.compactRow]}>
            <View style={[styles.stat, compact && styles.compactStat]}>
              <Text style={styles.statValue}>
                {progress.startValue === null ? "—" : formatMeasurement(progress.startValue, goal.unit)}
              </Text>
              <Text style={styles.statLabel}>Starting point</Text>
            </View>
            <View style={[styles.stat, compact && styles.compactStat]}>
              <Text style={[styles.statValue, styles.targetValue]}>
                {formatMeasurement(goal.targetValue, goal.unit)}
              </Text>
              <Text style={styles.statLabel}>Target</Text>
            </View>
          </View>
          <GoalNoDataNotice
            title={goal.type === "lift-pr" ? "No recorded PR yet" : "No measurements yet"}
            body={goal.type === "lift-pr" ? `Finish a workout with a confirmed ${goal.lift} set to track your PR.` : "Your progress will show here after your first check-in."}
          />
          <ActionButton secondary style={styles.emptyButton} label={goal.type === "lift-pr" ? "View your goals" : "Ask your coach to log one"} onPress={goal.type === "lift-pr" ? onViewProgress : onMessageCoach} />
        </>
      ) : (
        <>
          {achieved && (
            <GoalAchievedBanner
              detail={progress.achievedOn ? `Reached ${formatGoalDate(progress.achievedOn)}` : undefined}
            />
          )}

          <View style={[styles.statsRow, compact && styles.compactRow]}>
            <View style={[styles.stat, compact && styles.compactStat]}>
              <Text style={styles.statValue}>
                {formatMeasurement(progress.currentValue, goal.unit)}
              </Text>
              <Text style={styles.statLabel}>
                {goal.metricLabel} · {formatShortGoalDate(progress.asOf)}
              </Text>
            </View>
            <View style={[styles.stat, compact && styles.compactStat]}>
              <Text style={[styles.statValue, achieved && styles.achievedValue]}>
                {progress.percent}%
              </Text>
              <Text style={styles.statLabel}>Goal progress</Text>
            </View>
          </View>

      {/* Display progress inside a separate rounded panel */}
      <View style={styles.progressPanel}>
        <GoalProgressBar
          fraction={progress.fraction}
          percent={progress.percent}
          startValue={progress.startValue ?? progress.currentValue}
          currentValue={progress.currentValue}
          targetValue={goal.targetValue}
          unit={goal.unit}
          achieved={achieved}
        />

        <Text style={styles.summary}>
          {describeGoalProgress(goal, progress)}
        </Text>
      </View>
          {achieved && <ActionButton secondary style={styles.emptyButton} label="Plan your next goal" onPress={onMessageCoach} />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Main goal card
  card: {
    ...card,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7EA",
    padding: 20,
  },

  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  // Responsive layout for smaller screens
  compactRow: {
    alignItems: "flex-start",
    flexDirection: "column",
    gap: spacing.sm,
  },

  cardTitle: {
    ...textStyles.section,
    flexShrink: 1,
  },

  link: {
    color: colors.primaryDark,
    fontSize: typography.label,
    fontWeight: "600",
  },

  // View progress button
  viewProgress: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    justifyContent: "center",
    backgroundColor: "#EDF6F8",
    paddingHorizontal: 12,
    borderRadius: 12,
  },

  goalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
    marginTop: spacing.sm,
  },

  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  // Individual measurement and percentage cards
  stat: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#F4F8FA",
    borderRadius: 14,
    padding: 12,
  },

  compactStat: {
    flex: 0,
    width: "100%",
  },

  statValue: {
    ...textStyles.metric,
    color: colors.primaryDark,
  },

  targetValue: {
    color: colors.primaryDark,
    fontWeight: "500",
  },

  achievedValue: {
    color: colors.achieved,
    fontWeight: "500",
  },

  statLabel: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },

  // Rounded progress bar container
  progressPanel: {
    backgroundColor: "#F4FAFC",
    borderRadius: 14,
    padding: 12,
    marginTop: spacing.md,
  },

  summary: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.sm,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "700",
    marginTop: spacing.sm,
  },

  emptyBody: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },

  emptyButton: {
    marginTop: spacing.md,
    borderRadius: 12,
  },
});