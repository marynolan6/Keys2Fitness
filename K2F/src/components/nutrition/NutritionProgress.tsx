import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { BackHandler, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { PulsePressable } from "@/components/PulsePressable";
import { ActionButton } from "@/components/ActionButton";
import { PopCard, useProgressMotion } from "@/components/Motion";
import { Expandable } from "@/components/Expandable";
import { cardSurface } from "@/surfaces";
import { compareNutrition, nutritionAmount as amount, nutrients, nutrientLabels, type NutritionTargets, type NutritionTotals } from "@/utils/nutrition";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

// Keep the precision the coach entered; diary portions are displayed to tenths.
const formatTarget = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 17 }).format;

export default function NutritionProgress({ totals, goals, context }: { totals: NutritionTotals; goals: NutritionTargets; context: string }) {
  const [expanded, setExpanded] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  useFocusEffect(useCallback(() => {
    if (!expanded) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setExpanded(false); return true; });
    return () => sub.remove();
  }, [expanded]));
  const unit = (goals.calories ?? totals.calories) === 1 ? "calorie" : "calories";
  const calories = goals.calories === null ? `${amount(totals.calories)} ${unit} logged · No calorie target` : `${amount(totals.calories)} / ${formatTarget(goals.calories)} ${unit}`;
  const macros = `Protein ${amount(totals.protein)} g · Carbs ${amount(totals.carbs)} g · Fat ${amount(totals.fats)} g`;
  const { percent, remaining } = compareNutrition(totals.calories, goals.calories);
  // The shared card animation leaves the existing expandable content and press feedback intact.
  return <PopCard style={styles.card}>{() => <>
    <PulsePressable accessibilityLabel="Daily targets & intake" aria-expanded={expanded}
      accessibilityHint={`${calories}. ${macros}. ${expanded ? "Hides" : "Shows"} the full breakdown.`} onPress={() => setExpanded(!expanded)}
      style={styles.summary}>
      <View style={styles.values}><Text style={textStyles.eyebrow}>DAILY INTAKE</Text><Text numberOfLines={1} style={styles.details}>{expanded ? "Hide details" : "View details ›"}</Text></View>
      <View style={styles.energyPanel}>
        <View style={styles.energy}>
          <Text style={styles.bigNumber}>{amount(totals.calories)}</Text>
          <Text style={textStyles.body}>{goals.calories === null ? `${unit} logged` : `/ ${formatTarget(goals.calories)} ${unit}`}</Text>
        </View>
        {percent !== null && <View style={[styles.track, styles.summaryTrack]}><IntakeFill percent={percent} /></View>}
        <Text style={textStyles.meta}>{remaining === null ? "No calorie target assigned" : remaining === 0 ? "At calorie target" :
          `${Math.abs(remaining) < 0.1 ? "<0.1" : amount(Math.abs(remaining))} cal ${remaining < 0 ? "above target" : "remaining"}`}</Text>
      </View>
      <View style={[styles.macroRow, compact && styles.stackedMacros]}>
        {([["protein", "Protein"], ["carbs", "Carbs"], ["fats", "Fat"]] as const).map(([key, name]) => {
          const target = goals[key];
          const { percent: macroPercent } = compareNutrition(totals[key], target);
          return <View key={key} style={[styles.macro, !compact && styles.macroColumn]}>
            <Text style={textStyles.meta}>{name}</Text>
            <Text style={styles.macroAmount}>{amount(totals[key])}{"\u00a0g"}</Text>
            {target !== null && <Text style={textStyles.meta}>of {formatTarget(target)}{"\u00a0g"}</Text>}
            {macroPercent !== null && <View style={[styles.track, styles.macroTrack]}><IntakeFill percent={macroPercent} /></View>}
          </View>;
        })}
      </View>
    </PulsePressable>
    <Expandable expanded={expanded}><View style={styles.breakdown}>
      <Text style={styles.caption}>{context}</Text>
      <DailyTargetBreakdown totals={totals} goals={goals} />
      <ActionButton label="Close nutrition details" secondary onPress={() => setExpanded(false)} />
    </View></Expandable>
  </>}</PopCard>;
}

function IntakeFill({ percent }: { percent: number }) {
  return <Animated.View style={[styles.fill, useProgressMotion(percent)]} />;
}

export function DailyTargetBreakdown({ totals, goals, calorieUnit = nutrientLabels.calories.unit }: { totals: NutritionTotals; goals: NutritionTargets; calorieUnit?: string }) {
  return <>
    <Text style={styles.caption}>Current targets and intake logged for this day.</Text>
    {nutrients.map((key) => {
      const { label } = nutrientLabels[key];
      const unit = key === "calories" ? calorieUnit : nutrientLabels[key].unit;
      const target = goals[key];
      const { percent, remaining } = compareNutrition(totals[key], target);
      const targetText = target === null ? "Not assigned" : `${formatTarget(target)} ${unit}`;
      const distance = remaining === null ? 0 : Math.abs(remaining);
      return <View key={key} style={styles.nutrient}>
        <Text style={styles.label}>{label} ({unit})</Text>
        <View style={styles.values}>
          <Text style={styles.body}>{amount(totals[key])} {unit} logged</Text>
          <Text style={styles.target}>Target: {targetText}</Text>
        </View>
        {percent !== null && <View accessible accessibilityRole="progressbar" accessibilityLabel={`${label} intake`}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${amount(totals[key])} of ${targetText} logged`} style={styles.track}>
          <IntakeFill percent={percent} />
        </View>}
        {remaining !== null && <Text style={styles.caption}>
          {remaining === 0 ? "At target" : `${distance < 0.1 ? "<0.1" : amount(distance)} ${unit} ${remaining < 0 ? "above target" : "remaining"}`}
        </Text>}
      </View>;
    })}
  </>;
}

const styles = StyleSheet.create({
  card: cardSurface,
  summary: { borderRadius: radii.card, minHeight: layout.minTouchTarget, padding: spacing.md, gap: spacing.sm },
  breakdown: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  details: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  energyPanel: { backgroundColor: colors.surfaceMuted, borderRadius: radii.control, padding: spacing.sm, gap: spacing.sm },
  energy: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "baseline" },
  bigNumber: { ...textStyles.page, color: colors.primaryDeep, fontVariant: ["tabular-nums"], maxWidth: "100%" },
  macroRow: { flexDirection: "row", gap: spacing.sm },
  stackedMacros: { flexDirection: "column" },
  macro: { backgroundColor: colors.background, borderRadius: radii.control, borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth, padding: spacing.sm, gap: spacing.xs, minWidth: 0 },
  macroColumn: { flex: 1 },
  macroAmount: { ...textStyles.metric, color: colors.primaryDeep, fontVariant: ["tabular-nums"] },
  summaryTrack: { backgroundColor: colors.lake },
  macroTrack: { height: spacing.xs, backgroundColor: colors.surfaceMuted },
  caption: { color: colors.textMuted, fontSize: typography.label },
  nutrient: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md, marginTop: spacing.sm, gap: spacing.sm },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  body: { color: colors.text, fontSize: typography.body },
  values: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm },
  target: { color: colors.primaryDeep, fontSize: typography.body, fontWeight: "600" },
  track: { height: spacing.sm, backgroundColor: colors.surfaceMuted, borderRadius: radii.control, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primaryDark, borderRadius: radii.control },
});
