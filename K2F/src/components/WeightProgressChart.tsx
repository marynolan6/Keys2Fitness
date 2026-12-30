import { useMemo, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { ActionButton } from "./ActionButton";
import Animated, { useAnimatedProps } from "react-native-reanimated";
import Svg, { Circle, Line, Polygon, Polyline } from "react-native-svg";

import type { CheckIn } from "@/checkins/checkIn";
import { buildWeightChart, rangeLabel, weightRanges, type WeightPlot, type WeightRange } from "@/checkins/weightChart";
import { formatMeasurement, formatShortGoalDate, formatSignedMeasurement, type FitnessGoal } from "@/goals/goal";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";
import { card } from "@/surfaces";
import { PopCard, useAnimatedFraction } from "@/components/Motion";

const dateLabel = (date: string, year = false) => `${formatShortGoalDate(date)}${year ? `, ${date.slice(0, 4)}` : ""}`;
const weightLabel = (kg: number) => formatMeasurement(kg, "kg");
const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);

// Animate the length of the existing plot, never the underlying readings.
// Range changes remount this layer; points stay at their real coordinates.
function WeightLine({ points, length }: { points: string; length: number }) {
  const progress = useAnimatedFraction(1);
  const animatedProps = useAnimatedProps(() => {
    const value = progress.get();
    return {
      strokeDashoffset: length * (1 - value),
      opacity: value > 0 ? 1 : 0,
    };
  });

  return <AnimatedPolyline points={points} fill="none" stroke={colors.primaryDark}
    strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"
    strokeDasharray={[length, length]} animatedProps={animatedProps} />;
}

type WeightProgressChartProps = {
  checkIns: readonly CheckIn[];
  through: string;
  // An active weight goal, drawn as a target line.
  goal?: FitnessGoal;
};

export function WeightProgressChart({ checkIns, through, goal }: WeightProgressChartProps) {
  const [range, setRange] = useState<WeightRange>(30);
  const targetKg = goal?.targetValue;
  const chart = useMemo(() => buildWeightChart(checkIns, range, through, targetKg), [checkIns, range, through, targetKg]);
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);

  return <PopCard style={styles.card}>{() => <>
    <View style={styles.group}>
      <Text style={styles.title} accessibilityRole="header">Weight over time</Text>
      <Text style={styles.caption}>Sample check-ins · Ranges end {dateLabel(through, true)}</Text>
    </View>
    <View style={[styles.controls, compact && fontScale >= layout.largeFontScale && styles.stacked]}>
      {weightRanges.map((option) => {
        const selected = range === option;
        return <ActionButton key={option} label={rangeLabel(option)} selected={selected} style={styles.control}
          accessibilityLabel={`${rangeLabel(option)} weight chart`} onPress={() => setRange(option)} />;
      })}
    </View>
    {chart.kind === "empty" ? <Text accessibilityLiveRegion="polite" style={styles.notice}>
      {chart.hasEarlier ? "No weight check-ins in this range. Choose All time to see earlier readings."
        : "No check-in weights yet. Your first weigh-in will appear here."}
    </Text> : <WeightPlotView key={range} chart={chart} goal={goal} />}
  </>}</PopCard>;
}

function WeightPlotView({ chart, goal }: { chart: WeightPlot; goal?: FitnessGoal }) {
  const [width, setWidth] = useState(0);
  const [visibleReadings, setVisibleReadings] = useState(0);
  const { fontScale } = useWindowDimensions();
  const first = chart.points[0];
  const latest = chart.points[chart.points.length - 1];
  const radius = spacing.xs;
  const inset = spacing.sm * fontScale;
  const height = spacing.xl * 4 + 2 * inset;
  const x = (fraction: number) => radius + fraction * (width - 2 * radius);
  const y = (fraction: number) => inset + fraction * (height - 2 * inset);
  const coords = chart.points.map(point => ({ x: x(point.x), y: y(point.y) }));
  const points = coords.map(point => `${point.x},${point.y}`).join(" ");
  const length = coords.reduce((total, point, index) => {
    const previous = coords[index - 1];
    return previous ? total + Math.hypot(point.x - previous.x, point.y - previous.y) : total;
  }, 0);
  const area = `${x(first.x)},${y(1)} ${points} ${x(latest.x)},${y(1)}`;
  const crossYear = chart.startDate.slice(0, 4) !== chart.endDate.slice(0, 4);
  const singleDate = chart.startDate === chart.endDate;
  const ticks = [chart.highKg, (chart.highKg + chart.lowKg) / 2, chart.lowKg];
  const { targetY } = chart;
  const goalText = goal && targetY !== undefined
    ? `Goal ${weightLabel(goal.targetValue)} by ${dateLabel(goal.targetDate, true)}`
    : undefined;
  const change = chart.kind === "line" ? formatSignedMeasurement(latest.weightKg - first.weightKg, "kg") : null;
  const summary = [
    `Weight by check-in date. Latest: ${weightLabel(latest.weightKg)} on ${dateLabel(latest.date, true)}`,
    change && `Change: ${change}`,
    goalText,
  ].filter(Boolean).join(". ");

  return <>
    <View style={styles.stats}>
      <View style={styles.stat}>
        <Text style={styles.caption}>Latest check-in</Text>
        <Text style={styles.value}>{weightLabel(latest.weightKg)}</Text>
      </View>
      {chart.kind === "line" && <View style={styles.stat}>
        <Text style={styles.caption}>Change in range</Text>
        <Text style={styles.value}>{change}</Text>
      </View>}
    </View>
    <View accessible accessibilityRole="image" accessibilityLabel={`${summary}.`}>
      <Text style={styles.axisTitle}>Weight (lb)</Text>
      <View style={styles.plotRow}>
        <View style={[styles.scale, { height }]}>
          {ticks.map((kg, index) => <Text key={index} style={styles.axisLabel}>{weightLabel(kg)}</Text>)}
        </View>
        <View style={styles.plotColumn} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <View style={{ height }}>
            {width > 2 * radius && <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
              {chart.kind === "line" && <Polygon points={area} fill={colors.surfaceMuted} />}
              {ticks.map((_, i) => <Line key={i} x1={x(0)} x2={x(1)} y1={y(i / 2)} y2={y(i / 2)} stroke={colors.border} />)}
              {/* Drawn before the weight line and points so it never covers them. */}
              {targetY !== undefined && <Line x1={x(0)} x2={x(1)} y1={y(targetY)} y2={y(targetY)}
                stroke={colors.achieved} strokeWidth={2} strokeDasharray="6 4" />}
              {chart.kind === "line" && length > 0 && <WeightLine points={points} length={length} />}
              {chart.points.map((p) => <Circle key={p.id} cx={x(p.x)} cy={y(p.y)} r={radius} fill={colors.primaryDeep} />)}
            </Svg>}
          </View>
          <View style={[styles.dates, singleDate && styles.centered]}>
            <Text style={styles.axisLabel}>{dateLabel(chart.startDate, crossYear)}</Text>
            {!singleDate && <Text style={[styles.axisLabel, styles.endDate]}>{dateLabel(chart.endDate, crossYear)}</Text>}
          </View>
          <Text style={[styles.axisTitle, styles.dateTitle]}>Check-in date</Text>
        </View>
      </View>
      {goalText && <View style={styles.legend}>
        <View style={styles.legendSwatch} />
        <Text style={styles.legendText}>{goalText}</Text>
      </View>}
    </View>
    <Text accessibilityLiveRegion="polite" style={chart.kind === "line" ? styles.caption : styles.notice}>
      {chart.kind === "single" ? `One check-in: ${dateLabel(latest.date, true)}. A second date is needed to show a trend.`
        : chart.kind === "same-day" ? `${chart.points.length} check-ins on ${dateLabel(latest.date, true)}. A second date is needed to show a trend.`
         : `${chart.points.length} check-ins in this range`}
    </Text>
    <ActionButton secondary expanded={visibleReadings > 0} label={visibleReadings ? "Hide readings" : "Show readings"}
      onPress={() => setVisibleReadings(visibleReadings ? 0 : 10)} />
    {visibleReadings > 0 && <>
      {chart.points.slice(-visibleReadings).reverse().map((point) => <View key={point.id} accessible
        accessibilityLabel={`${dateLabel(point.date, true)}, ${weightLabel(point.weightKg)}`} style={styles.reading}>
        <Text style={textStyles.meta}>{dateLabel(point.date, true)}</Text><Text style={textStyles.label}>{weightLabel(point.weightKg)}</Text>
      </View>)}
      {visibleReadings < chart.points.length && <ActionButton secondary label="Show older readings" onPress={() => setVisibleReadings((n) => n + 10)} />}
    </>}
  </>;
}

const styles = StyleSheet.create({
  card: { ...card, gap: spacing.md, marginBottom: spacing.md },
  group: { gap: spacing.xs },
  title: textStyles.section,
  caption: { color: colors.textMuted, fontSize: typography.label },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stacked: { flexDirection: "column" },
  control: { flexGrow: 1 },
  reading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm,
    paddingTop: spacing.sm, borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, columnGap: spacing.xl },
  stat: { flexGrow: 1, flexBasis: spacing.xl * 4, padding: spacing.sm, borderRadius: radii.control, backgroundColor: colors.background, gap: spacing.xs },
  value: textStyles.metric,
  notice: { color: colors.text, fontSize: typography.body, backgroundColor: colors.surfaceMuted, borderRadius: radii.control, padding: spacing.md },
  axisTitle: { color: colors.textMuted, fontSize: typography.caption, fontWeight: "600" },
  axisLabel: { color: colors.textMuted, fontSize: typography.caption, flexShrink: 1, fontVariant: ["tabular-nums"] },
  plotRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  scale: { justifyContent: "space-between", alignItems: "flex-end" },
  plotColumn: { flex: 1, minWidth: 0 },
  dates: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  centered: { justifyContent: "center" },
  endDate: { textAlign: "right" },
  dateTitle: { textAlign: "center", marginTop: spacing.xs },
  legend: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  legendSwatch: { width: spacing.lg, borderTopWidth: 2, borderStyle: "dashed", borderColor: colors.achieved },
  legendText: { color: colors.text, fontSize: typography.label, fontWeight: "600", flexShrink: 1 },
});
