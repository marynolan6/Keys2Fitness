import { SymbolView } from "expo-symbols";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { ActionButton } from "@/components/ActionButton";
import { PopCard } from "@/components/Motion";
import { FoodMacroChips } from "./FoodMacroChips";
import { meals, nutrientLabels, nutritionAmount, type getDailyNutrition, type FoodEntry, type Meal } from "@/utils/nutrition";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";
import { card } from "@/surfaces";

const mealIcons = {
  Breakfast: { ios: "sunrise", android: "wb_twilight", web: "wb_twilight" },
  Lunch: { ios: "sun.max", android: "light_mode", web: "light_mode" },
  Dinner: { ios: "moon", android: "dark_mode", web: "dark_mode" },
  Snacks: { ios: "leaf", android: "eco", web: "eco" },
} as const;

export function DailyMealLog({ day: { byMeal, mealCalories, count }, actions }: {
  day: ReturnType<typeof getDailyNutrition>;
  actions?: { search: () => void; add: (meal: Meal) => void; edit: (entry: FoodEntry) => void };
}) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  return <View style={styles.card}>
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>Food log</Text>
      {actions && <ActionButton inline label="Search foods" onPress={actions.search} />}
    </View>
    <Text style={styles.caption}>{actions ? `${count} ${count === 1 ? "entry" : "entries"} logged` : count ? "Foods logged by the client. Read-only." : "No foods logged for this day."}</Text>
    {meals.map((meal) => <View key={meal} style={styles.meal}>
      <View style={styles.header}>
        <View style={styles.mealHeading}><View style={styles.icon} aria-hidden importantForAccessibility="no-hide-descendants">
          <SymbolView name={mealIcons[meal]} size={spacing.lg} tintColor={colors.primaryDeep} />
        </View><View style={styles.mealText}><Text accessibilityRole="header" style={styles.mealTitle}>{meal}</Text>
          <Text style={styles.caption} accessibilityLabel={`${meal} total: ${nutritionAmount(mealCalories[meal])} calories`}>
            {nutritionAmount(mealCalories[meal])} {nutrientLabels.calories.unit} total</Text>
        </View></View>
        {actions && <ActionButton inline secondary label="+ Add food" accessibilityLabel={`Add food to ${meal}`} onPress={() => actions.add(meal)} />}
      </View>
      {byMeal[meal].map((entry) => <FoodRow key={entry.id} entry={entry} compact={compact} onEdit={actions?.edit} />)}
      {!byMeal[meal].length && <Text style={styles.caption}>No food logged.</Text>}
    </View>)}
  </View>;
}

function FoodRow({ entry, compact, onEdit }: { entry: FoodEntry; compact: boolean; onEdit?: (entry: FoodEntry) => void }) {
  const serving = entry.serving || "Serving not specified";
  const detail = `${entry.meal}. ${serving}. ${entry.calories} calories. Protein ${entry.protein} grams, carbs ${entry.carbs} grams, fat ${entry.fats} grams.`;
  const content = <>
    <View style={[styles.foodHeading, compact && styles.stacked]}>
      <View style={[styles.foodText, !compact && styles.foodTextColumn]}>
        <Text style={styles.label}>{entry.name}</Text>
        <Text style={styles.caption}>{serving}</Text>
      </View>
      <View style={styles.foodValue}>
        <Text style={styles.calories}>{nutritionAmount(entry.calories)}{"\u00a0"}{nutrientLabels.calories.unit}</Text>
        {onEdit && <Text numberOfLines={1} style={styles.editLink}>Edit</Text>}
      </View>
    </View>
    <FoodMacroChips totals={entry} />
  </>;
  // A newly mounted food entry pops in once; the pressable keeps its normal feedback.
  return <PopCard>{() => onEdit ? <PulsePressable accessibilityLabel={`Edit ${entry.name}`} accessibilityHint={detail}
    onPress={() => onEdit(entry)} style={styles.food}>{content}</PulsePressable>
    : <View style={styles.food} accessible accessibilityLabel={`${entry.name}. ${detail}`}>{content}</View>}</PopCard>;
}

const styles = StyleSheet.create({
  card: { ...card, gap: spacing.sm },
  title: { ...textStyles.section, flexShrink: 1 },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  caption: { color: colors.textMuted, fontSize: typography.label },
  mealTitle: textStyles.label,
  mealHeading: { flexDirection: "row", alignItems: "center", gap: spacing.sm, maxWidth: "100%" },
  mealText: { minWidth: 0, flexShrink: 1 },
  icon: { padding: spacing.sm, borderRadius: radii.button, backgroundColor: colors.lake,
    borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  meal: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.sm, gap: spacing.sm },
  food: { minHeight: layout.minTouchTarget, gap: spacing.sm, padding: spacing.sm, borderRadius: radii.control,
    backgroundColor: colors.background, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  foodHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  foodText: { gap: spacing.xs, minWidth: 0 },
  foodTextColumn: { flex: 1 },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  calories: { ...textStyles.label, color: colors.primaryDeep, fontVariant: ["tabular-nums"] },
  foodValue: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between",
    gap: spacing.sm, flexShrink: 1, maxWidth: "100%" },
  editLink: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
});
