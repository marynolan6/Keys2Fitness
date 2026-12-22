import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { GoalNoDataNotice } from "@/components/GoalStatusBanner";
import { formatShortGoalDate } from "@/goals/goal";
import { buildStatItems, ClientStats, StatItem } from "@/profile/stats";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

type ProgressStatsSectionProps = {
  stats: ClientStats;
};

export function ProgressStatsSection({ stats }: ProgressStatsSectionProps) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale) || width < layout.maxContentWidth;
  const items = buildStatItems(stats, formatShortGoalDate);
  const nothingRecorded = items.every((item) => item.value === null);

  return (
    <View style={styles.card} accessibilityRole="summary">
      <Text style={styles.eyebrow}>PROGRESS</Text>
      <Text style={styles.cardTitle} accessibilityRole="header">
        Body & fitness statistics
      </Text>
      <Text style={styles.caption}>
        {stats.latestWeight
          ? `Most recent check-in: ${formatShortGoalDate(stats.latestWeight.date)}`
          : "No weigh-in recorded yet"}
      </Text>

      {nothingRecorded ? (
        <GoalNoDataNotice
          title="No statistics yet"
          body="Your stats will fill in as you and your coach record check-ins and workouts."
        />
      ) : (
        <View style={styles.grid}>
          {items.map((item) => (
            <StatTile key={item.label} item={item} compact={compact} />
          ))}
        </View>
      )}
    </View>
  );
}

function StatTile({ item, compact }: { item: StatItem; compact: boolean }) {
  const missing = item.value === null;
  const sublabel = missing ? "Not recorded" : item.detail;

  return (
    <View
      style={[styles.tile, compact && styles.tileCompact]}
      accessible
      accessibilityLabel={`${item.label}: ${missing ? "not recorded" : item.value}${
        item.detail && !missing ? `, ${item.detail}` : ""
      }`}
    >
      <Text style={[textStyles.metric, missing && styles.valueMissing]}>
        {missing ? "—" : item.value}
      </Text>
      <Text style={styles.label}>
        {item.label}
      </Text>
      {sublabel && <Text style={[styles.sublabel, missing && styles.sublabelMissing]}>{sublabel}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  eyebrow: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "300",
    marginTop: spacing.xs,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: spacing.sm,
    rowGap: spacing.md,
  },
  tile: {
    paddingRight: spacing.sm,
    width: "33.33%",
  },
  tileCompact: {
    width: "50%",
  },
  valueMissing: {
    color: colors.textMuted,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.label,
  },
  sublabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  sublabelMissing: {
    fontStyle: "italic",
  },
});
