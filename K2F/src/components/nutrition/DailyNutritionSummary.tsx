import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { PopCard } from "@/components/Motion";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { useLocalDay } from "@/hooks/useLocalDay";
import { useQuickAction } from "@/hooks/useQuickAction";
import type { ClientNutrition } from "@/nutrition/nutritionRepository";
import { featuredCard } from "@/surfaces";
import { colors, spacing, textStyles } from "@/theme";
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
  useQuickAction(() => {
    setDate(today);
    setFeedback("");
    setEditor({ meal: "Breakfast" });
  });
  const day = getDailyNutrition(diary.entries, date);
  const context = `${clientName} · ${calendarDateLabel(date)}`;
  return <View style={{ gap: spacing.md }}>
    <DiaryDayNavigator date={date} today={today} onChange={(next) => { setDate(next); setFeedback(""); }} />
    <NutritionProgress totals={day.totals} goals={diary.plan.targets} context={context} />
    <ActionButton secondary label={`Saved foods (${diary.savedFoods.length})`}
      onPress={() => setEditor({ meal: "Breakfast", list: "Saved foods" })} />
    {!editor && !!feedback && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}
    <DailyMealLog day={day} actions={{ search: () => setEditor({ meal: "Breakfast", list: "Sample catalog" }),
      add: (meal) => setEditor({ meal }), edit: (entry) => setEditor({ meal: entry.meal, entry }) }} />
    <PopCard index={1} style={local.tip}>{() => <>
      <Text accessibilityRole="header" style={styles.heading}>Coach nutrition tips</Text>
      <Text style={styles.muted}>Current plan for {clientName}</Text>
      <Text style={textStyles.body}>{diary.plan.tip.trim() || "No coach tips for this plan yet."}</Text>
    </>}</PopCard>
    {editor && <FoodEntryEditor initialMeal={editor.meal} entry={editor.entry} initialList={editor.list}
       diary={diary} onLibraryChange={onLibraryChange} date={date} context={context} onClose={() => setEditor(null)}
       onDelete={(id) => { deleteEntry(id); setFeedback("Food removed from this day."); setEditor(null); }}
       onSave={(food, saveToLibrary) => { saveEntry(food, !!editor.entry, saveToLibrary); setFeedback(`${food.name} saved to ${food.meal}.`); setEditor(null); }} />}
  </View>;
}

const local = StyleSheet.create({
  tip: { ...featuredCard, gap: spacing.xs, backgroundColor: colors.lake },
});
