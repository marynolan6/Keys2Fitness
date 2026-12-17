import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Animated, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { useAnimatedPercent } from "@/components/Motion";
import { Expandable } from "@/components/Expandable";
import { compareNutrition, nutritionAmount as amount, nutrients, nutrientLabels, type NutritionTargets, type NutritionTotals } from "@/utils/nutrition";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";

// Keep the precision the coach entered; diary portions are displayed to tenths.
const formatTarget = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 17 }).format;

export default function NutritionProgress({ totals, goals, context }: { totals: NutritionTotals; goals: NutritionTargets; context: string }) {
  const [expanded, setExpanded] = useState(false);
  useFocusEffect(useCallback(() => {
    if (!expanded) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setExpanded(false); return true; });
    return () => sub.remove();
  }, [expanded]));
  const unit = (goals.calories ?? totals.calories) === 1 ? "calorie" : "calories";
  const calories = goals.calories === null ? `${amount(totals.calories)} ${unit} logged · No calorie target` : `${amount(totals.calories)} / ${formatTarget(goals.calories)} ${unit}`;
  const macros = `Protein ${amount(totals.protein)} g · Carbs ${amount(totals.carbs)} g · Fat ${amount(totals.fats)} g`;
  const { percent, remaining } = compareNutrition(totals.calories, goals.calories);
  return <View style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel="Daily targets & intake" aria-expanded={expanded}
      accessibilityHint={`${calories}. ${macros}. ${expanded ? "Hides" : "Shows"} the full breakdown.`} onPress={() => setExpanded(!expanded)}
      style={({ pressed }) => [styles.summary, pressed && styles.pressed]}>
      <View style={styles.values}><Text style={textStyles.eyebrow}>DAILY INTAKE</Text><Text style={styles.details}>{expanded ? "Hide details" : "View details ›"}</Text></View>
      <View style={styles.energy}>
        <Text style={styles.bigNumber}>{amount(totals.calories)}</Text>
        <Text style={textStyles.body}>{goals.calories === null ? `${unit} logged` : `/ ${formatTarget(goals.calories)} ${unit}`}</Text>
      </View>
      {percent !== null && <View style={styles.track}><IntakeFill percent={percent} /></View>}
      <Text style={textStyles.meta}>{remaining === null ? "No calorie target assigned" : remaining === 0 ? "At calorie target" :
        `${Math.abs(remaining) < 0.1 ? "<0.1" : amount(Math.abs(remaining))} cal ${remaining < 0 ? "above target" : "remaining"}`}</Text>
      <View style={styles.macroRow}>{([['Protein', totals.protein], ['Carbs', totals.carbs], ['Fat', totals.fats]] as const).map(([name, value]) =>
        <View key={name} style={styles.macro}><Text style={textStyles.meta}>{name}</Text><Text style={textStyles.label}>{amount(value)} g</Text></View>)}</View>
    </Pressable>
    <Expandable expanded={expanded}><View style={styles.breakdown}>
      <Text style={styles.caption}>{context}</Text>
      <DailyTargetBreakdown totals={totals} goals={goals} />
      <ActionButton label="Close nutrition details" secondary onPress={() => setExpanded(false)} />
    </View></Expandable>
  </View>;
}

function IntakeFill({ percent }: { percent: number }) {
  const width = useAnimatedPercent(percent);
  return <Animated.View style={[styles.fill, { width }]} />;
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
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radii.card },
  summary: { borderRadius: radii.card, minHeight: layout.minTouchTarget, padding: spacing.md, gap: spacing.sm },
  breakdown: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  pressed: { backgroundColor: colors.backgroundMiddle },
  details: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  energy: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "baseline" },
  bigNumber: { ...textStyles.page, fontVariant: ["tabular-nums"], maxWidth: "100%" },
  macroRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.sm },
  macro: { flexGrow: 1, maxWidth: "100%" },
  caption: { color: colors.textMuted, fontSize: typography.label },
  nutrient: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md, marginTop: spacing.sm, gap: spacing.sm },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  body: { color: colors.text, fontSize: typography.body },
  values: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm },
  target: { color: colors.primaryDeep, fontSize: typography.body, fontWeight: "600" },
  track: { height: spacing.sm, backgroundColor: colors.progressTrack, borderRadius: radii.control, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primaryDark, borderRadius: radii.control },
});
