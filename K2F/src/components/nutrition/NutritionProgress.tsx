import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { NutritionDialog } from "./NutritionDialog";
import { compareNutrition, nutritionAmount as amount, nutrients, nutrientLabels, type NutritionTargets, type NutritionTotals } from "@/utils/nutrition";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";

// Keep the precision the coach entered; diary portions are displayed to tenths.
const formatTarget = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 17 }).format;

export default function NutritionProgress({ totals, goals, context }: { totals: NutritionTotals; goals: NutritionTargets; context: string }) {
  const [expanded, setExpanded] = useState(false);
  const unit = (goals.calories ?? totals.calories) === 1 ? "calorie" : "calories";
  const calories = goals.calories === null ? `${amount(totals.calories)} ${unit} logged · No calorie target` : `${amount(totals.calories)} / ${formatTarget(goals.calories)} ${unit}`;
  const macros = `Protein ${amount(totals.protein)} g · Carbs ${amount(totals.carbs)} g · Fat ${amount(totals.fats)} g`;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Daily targets & intake" accessibilityState={{ expanded }}
      accessibilityHint={`${calories}. ${macros}. Opens the full breakdown.`} onPress={() => setExpanded(true)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.values}><Text style={styles.label}>Daily targets &amp; intake</Text><Text style={styles.target}>View details ›</Text></View>
      <Text style={textStyles.metric}>{calories}</Text><Text style={styles.caption}>{macros}</Text>
    </Pressable>
    {expanded && <NutritionDialog title="Daily targets & intake" closeLabel="Close nutrition details" onClose={() => setExpanded(false)}>
      <Text style={styles.caption}>{context}</Text>
      <DailyTargetBreakdown totals={totals} goals={goals} />
    </NutritionDialog>}
  </>;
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
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>}
        {remaining !== null && <Text style={styles.caption}>
          {remaining === 0 ? "At target" : `${distance < 0.1 ? "<0.1" : amount(distance)} ${unit} ${remaining < 0 ? "above target" : "remaining"}`}
        </Text>}
      </View>;
    })}
  </>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.card, minHeight: layout.minTouchTarget, padding: spacing.md, gap: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderLeftWidth: spacing.xs, borderLeftColor: colors.primaryDark },
  pressed: { backgroundColor: colors.surfaceMuted },
  caption: { color: colors.textMuted, fontSize: typography.label },
  nutrient: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md, marginTop: spacing.sm, gap: spacing.sm },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  body: { color: colors.text, fontSize: typography.body },
  values: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm },
  target: { color: colors.primaryDeep, fontSize: typography.body, fontWeight: "600" },
  track: { height: spacing.sm, backgroundColor: colors.progressTrack, borderRadius: radii.control, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primaryDark, borderRadius: radii.control },
});
