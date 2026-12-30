import { StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing, textStyles } from "@/theme";
import { nutritionAmount, type NutritionTotals } from "@/utils/nutrition";

const macros = [["protein", "Protein"], ["carbs", "Carbs"], ["fats", "Fat"]] as const;

// Keep each amount and its unit together when the food card wraps.
export function FoodMacroChips({ totals }: { totals: NutritionTotals }) {
  return <View style={styles.row}>
    {macros.map(([key, label]) => <View key={key} style={styles.chip}>
      <Text style={textStyles.meta}>{label} <Text style={styles.value}>{nutritionAmount(totals[key])}{"\u00a0g"}</Text></Text>
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  chip: { backgroundColor: colors.surfaceMuted, borderRadius: radii.control, paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs, maxWidth: "100%", flexShrink: 1 },
  value: { ...textStyles.label, color: colors.primaryDeep, fontVariant: ["tabular-nums"] },
});
