import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { useLocalDay } from "@/hooks/useLocalDay";
import type { ClientNutrition } from "@/nutrition/nutritionRepository";
import { colors, radii, spacing, textStyles } from "@/theme";
import { calendarDateLabel } from "@/utils/calendarDate";
import { diaryDateOrToday, getDailyNutrition, type FoodEntry, type Meal } from "@/utils/nutrition";
import { DailyMealLog } from "./DailyMealLog";
import { DiaryDayNavigator } from "./DiaryDayNavigator";
import { FoodEntryEditor } from "./FoodEntryEditor";
import type { FoodFilter, FoodLibraryProps } from "./FoodPicker";
import NutritionProgress from "./NutritionProgress";

export default function DailyNutritionSummary({ diary, initialDate, saveEntry, deleteEntry, onLibraryChange, clientName }: FoodLibraryProps & {
  diary: ClientNutrition; clientName: string; initialDate?: string; deleteEntry: (id: string) => void;
  saveEntry: (food: FoodEntry, editing: boolean, saveToLibrary: boolean) => void;
}) {
  const today = useLocalDay();
  const [date, setDate] = useState(() => diaryDateOrToday(initialDate, today));
  const [editor, setEditor] = useState<{ meal: Meal; entry?: FoodEntry; list?: FoodFilter["list"] } | null>(null);
  const [feedback, setFeedback] = useState("");
  const day = getDailyNutrition(diary.entries, date);
  const context = `${clientName} · ${calendarDateLabel(date)}`;
  return <View style={{ gap: spacing.md }}>
    <DiaryDayNavigator date={date} today={today} onChange={(next) => { setDate(next); setFeedback(""); }} />
    <NutritionProgress totals={day.totals} goals={diary.plan.targets} context={context} />
    <View style={local.library}>
      <Text accessibilityRole="header" style={textStyles.label}>Your food library</Text>
      <Text style={textStyles.meta}>Saved servings stay here for this demo session.</Text>
      <ActionRow>
        <ActionButton secondary label={`Saved foods (${diary.savedFoods.length})`}
          onPress={() => setEditor({ meal: "Breakfast", list: "Saved foods" })} />
        <ActionButton secondary label={`Favorites (${diary.savedFoods.filter(item => item.favorite).length})`}
          onPress={() => setEditor({ meal: "Breakfast", list: "Favorites" })} />
      </ActionRow>
    </View>
    {!editor && !!feedback && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}
    <DailyMealLog day={day} actions={{ search: () => setEditor({ meal: "Breakfast", list: "Sample catalog" }),
      add: (meal) => setEditor({ meal }), edit: (entry) => setEditor({ meal: entry.meal, entry }) }} />
    <View style={local.tip}>
      <Text accessibilityRole="header" style={styles.heading}>Coach nutrition tips</Text>
      <Text style={styles.muted}>Current plan for {clientName}</Text>
      <Text style={textStyles.body}>{diary.plan.tip.trim() || "No coach tips for this plan yet."}</Text>
    </View>
    {editor && <FoodEntryEditor initialMeal={editor.meal} entry={editor.entry} initialList={editor.list}
       diary={diary} onLibraryChange={onLibraryChange} date={date} context={context} onClose={() => setEditor(null)}
       onDelete={(id) => { deleteEntry(id); setFeedback("Food removed from this day."); setEditor(null); }}
       onSave={(food, saveToLibrary) => { saveEntry(food, !!editor.entry, saveToLibrary); setFeedback(`${food.name} saved to ${food.meal}.`); setEditor(null); }} />}
  </View>;
}

const local = StyleSheet.create({
  library: { gap: spacing.sm },
  tip: { padding: spacing.md, gap: spacing.xs, borderRadius: radii.card, backgroundColor: colors.lake },
});
