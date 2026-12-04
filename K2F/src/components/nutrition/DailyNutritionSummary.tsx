import { useState } from "react";
import { Text, View } from "react-native";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { useLocalDay } from "@/hooks/useLocalDay";
import type { ClientNutrition } from "@/nutrition/nutritionRepository";
import { spacing, textStyles } from "@/theme";
import { calendarDateLabel } from "@/utils/calendarDate";
import { diaryDateOrToday, getDailyNutrition, saveFoodEntry, type FoodEntry, type FoodValues, type Meal } from "@/utils/nutrition";
import { DailyMealLog } from "./DailyMealLog";
import { DiaryDayNavigator } from "./DiaryDayNavigator";
import { FoodEntryEditor } from "./FoodEntryEditor";
import type { FoodFilter } from "./FoodPicker";
import NutritionProgress from "./NutritionProgress";

export default function DailyNutritionSummary({ diary, initialDate, updateFood, onFavorite, clientName }: {
  diary: ClientNutrition; clientName: string; initialDate?: string; updateFood: (update: (entries: FoodEntry[]) => FoodEntry[]) => void;
  onFavorite: (food: FoodValues, favorite: boolean) => void;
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
    {!editor && !!feedback && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}
    <DailyMealLog day={day} actions={{ search: () => setEditor({ meal: "Breakfast", list: "Sample catalog" }),
      add: (meal) => setEditor({ meal }), edit: (entry) => setEditor({ meal: entry.meal, entry }) }} />
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Coach nutrition tips</Text>
      <Text style={styles.muted}>Current plan for {clientName}</Text>
      <Text style={textStyles.body}>{diary.plan.tip.trim() || "No coach tips for this plan yet."}</Text>
    </View>
    {editor && <FoodEntryEditor initialMeal={editor.meal} entry={editor.entry} initialList={editor.list}
      diary={diary} onFavorite={onFavorite} date={date} context={context} onClose={() => setEditor(null)}
      onDelete={(id) => { updateFood((current) => current.filter((item) => item.id !== id)); setFeedback("Food removed from this day."); setEditor(null); }}
      onSave={(food) => { updateFood((current) => saveFoodEntry(current, food, !!editor.entry)); setFeedback(`${food.name} saved to ${food.meal}.`); setEditor(null); }} />}
  </View>;
}
