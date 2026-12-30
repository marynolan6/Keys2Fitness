import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import type { CheckIn } from "@/checkins/checkIn";
import { GoalRings, type GoalRing } from "@/components/GoalRings";
import { formatMeasurement, formatShortGoalDate, getGoalProgress, type FitnessGoal } from "@/goals/goal";
import { withGoalReadings } from "@/goals/goalProgress";
import type { LiftRecords } from "@/goals/liftRecords";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

const ringColors = [colors.primaryDeep, colors.primary, colors.controlBorder] as const;

// Both roles use the same saved demo goals and measured readings. Never
// substitute a preview client's lift records for another client's records.
export function GoalRingsOverview({ goals, checkIns, records }: {
  goals: readonly FitnessGoal[];
  checkIns: readonly CheckIn[];
  records?: LiftRecords;
}) {
  const { fontScale } = useWindowDimensions();
  if (!goals.length) return <Text style={textStyles.meta}>No goals yet.</Text>;

  const items = goals.map((goal, index) => {
    const unavailable = goal.type === "lift-pr" && records === undefined;
    const progress = getGoalProgress(withGoalReadings(goal, checkIns, records));
    const measured = !unavailable && progress.status !== "no-data";
    const achieved = measured && progress.status === "achieved";
    const ring: GoalRing = {
      id: goal.id,
      fraction: measured ? progress.fraction : null,
      percent: measured ? progress.percent : null,
      color: achieved ? colors.achieved : ringColors[index % ringColors.length],
      achieved,
    };
    const target = formatMeasurement(goal.targetValue, goal.unit);
    const current = measured ? formatMeasurement(progress.currentValue, goal.unit) : null;
    const readingStatus = unavailable ? "Workout history unavailable" : "No readings yet";
    const detail = current !== null ? `Now ${current} · Target ${target}`
      : `${readingStatus} · Target ${target}`;
    const accessibleLabel = `${goal.title}. ${ring.percent === null ? "Progress not available" :
      `${ring.percent}% of goal reached`}. ${detail}`;
    return { goal, ring, detail, current, target, readingStatus, asOf: progress.asOf, accessibleLabel };
  });

  // More than three goals get a second dial instead of squeezing the rings.
  const groups = Array.from({ length: Math.ceil(items.length / 3) }, (_, index) =>
    items.slice(index * 3, index * 3 + 3));

  return <View style={styles.groups}>
    {groups.map(group => {
      const single = group.length === 1 ? group[0] : undefined;
      if (single) return <View key={single.goal.id} style={styles.group} accessible
        accessibilityLabel={single.accessibleLabel}>
        <Text style={styles.singleTitle}>{single.goal.title}</Text>
        <GoalRings rings={[single.ring]} />
        <View style={[styles.stats, fontScale >= layout.largeFontScale && styles.stack]}>
          <View style={styles.stat}>
            <Text style={textStyles.meta}>{single.goal.type === "lift-pr" ? "Best recorded set" : "Latest reading"}</Text>
            <Text style={styles.value}>{single.current ?? "—"}</Text>
            {single.current !== null && <Text style={textStyles.meta}>{formatShortGoalDate(single.asOf)}</Text>}
          </View>
          <View style={styles.stat}>
            <Text style={textStyles.meta}>Target</Text>
            <Text style={[styles.value, single.ring.achieved && styles.achievedValue]}>{single.target}</Text>
          </View>
        </View>
        {single.current === null && <Text style={textStyles.meta}>{single.readingStatus}</Text>}
      </View>;

      return <View key={group[0].goal.id} style={styles.group}>
        <GoalRings rings={group.map(item => item.ring)} />
        {group.map(({ goal, ring, detail, accessibleLabel }) => <View key={goal.id} style={styles.row}
          accessible accessibilityLabel={accessibleLabel}>
          <View style={[styles.marker, { backgroundColor: ring.color }]} />
          <View style={styles.identity}>
            <View style={styles.heading}>
              <Text style={styles.title}>{goal.title}</Text>
              {ring.percent !== null && <Text style={[styles.value, ring.achieved && styles.achievedValue]}>{ring.percent}%</Text>}
            </View>
            <Text style={textStyles.meta}>{detail}</Text>
            {ring.achieved && <Text style={styles.achieved}>Goal reached</Text>}
          </View>
        </View>)}
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  groups: { gap: spacing.md },
  group: { backgroundColor: colors.background, borderRadius: radii.card, borderWidth: 1,
    borderColor: colors.border, padding: spacing.sm + spacing.xs, gap: spacing.md },
  singleTitle: { ...textStyles.section, textAlign: "center" },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stack: { flexDirection: "column" },
  stat: { flexGrow: 1, flexBasis: spacing.xl * 3, flexShrink: 1, minWidth: 0,
    backgroundColor: colors.surface, borderRadius: radii.control, borderWidth: 1,
    borderColor: colors.border, padding: spacing.sm, gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  marker: { width: spacing.sm, height: spacing.sm, borderRadius: spacing.sm / 2, marginTop: spacing.sm },
  identity: { flex: 1, minWidth: 0, gap: spacing.xs },
  heading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs, alignItems: "baseline" },
  title: { ...textStyles.label, flexShrink: 1 },
  value: { ...textStyles.metric, color: colors.primaryDeep },
  achievedValue: { color: colors.achievedDeep },
  achieved: { ...textStyles.label, color: colors.achievedDeep },
});
