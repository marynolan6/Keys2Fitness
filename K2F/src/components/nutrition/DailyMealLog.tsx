import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { meals, nutrientLabels, nutritionAmount, type getDailyNutrition, type FoodEntry, type Meal } from "@/utils/nutrition";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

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
      {actions && <Action label="Search foods" onPress={actions.search} />}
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
        {actions && <Action label="+ Add food" name={`Add food to ${meal}`} onPress={() => actions.add(meal)} />}
      </View>
      {byMeal[meal].map((entry) => <FoodRow key={entry.id} entry={entry} compact={compact} onEdit={actions?.edit} />)}
      {!byMeal[meal].length && <Text style={styles.caption}>No food logged.</Text>}
    </View>)}
  </View>;
}

function FoodRow({ entry, compact, onEdit }: { entry: FoodEntry; compact: boolean; onEdit?: (entry: FoodEntry) => void }) {
  const serving = entry.serving || "Serving not specified";
  const detail = `${entry.meal}. ${serving}. ${entry.calories} calories. Protein ${entry.protein} grams, carbs ${entry.carbs} grams, fat ${entry.fats} grams.`;
  const row = [styles.food, compact && styles.stacked];
  const content = <>
    <View style={styles.foodText}>
      <Text style={styles.label}>{entry.name}</Text><Text style={styles.caption}>{serving}</Text>
      <Text style={styles.caption}>Protein {entry.protein} g · Carbs {entry.carbs} g · Fat {entry.fats} g</Text>
    </View>
    <View style={styles.foodValue}>
      <Text style={styles.label}>{entry.calories} {nutrientLabels.calories.unit}</Text>
      {onEdit && <Text style={styles.editLink}>Edit</Text>}
    </View>
  </>;
  return onEdit ? <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${entry.name}`} accessibilityHint={detail}
    onPress={() => onEdit(entry)} style={({ pressed }) => [row, pressed && styles.pressed]}>{content}</Pressable>
    : <View style={row} accessible accessibilityLabel={`${entry.name}. ${detail}`}>{content}</View>;
}

function Action({ label, name = label, onPress }: {
  label: string; name?: string; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
    <Text style={styles.buttonText}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm },
  title: { ...textStyles.section, flexShrink: 1 },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  caption: { color: colors.textMuted, fontSize: typography.label },
  mealTitle: textStyles.label,
  mealHeading: { flexDirection: "row", alignItems: "center", gap: spacing.sm, maxWidth: "100%" },
  mealText: { minWidth: 0, flexShrink: 1 },
  icon: { padding: spacing.sm, borderRadius: radii.button, backgroundColor: colors.surfaceMuted },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  meal: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.sm, gap: spacing.sm },
  food: { flexDirection: "row", alignItems: "center", minHeight: layout.minTouchTarget, gap: spacing.sm, padding: spacing.sm, borderRadius: radii.control, backgroundColor: colors.background },
  foodText: { flex: 1, gap: spacing.xs, minWidth: 0 },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  foodValue: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  editLink: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  button: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, justifyContent: "center", alignItems: "center", padding: spacing.sm,
    backgroundColor: colors.surface, borderColor: colors.primaryDark, borderWidth: 1, borderRadius: radii.control },
  buttonText: { color: colors.primaryDeep, fontSize: typography.label, fontWeight: "600", textAlign: "center" },
  pressed: { backgroundColor: colors.surfaceMuted },
});
