import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { BuilderButton } from "@/components/WorkoutBuilderControls";
import { SectionMasthead, PageTitle } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { DailyMealLog } from "@/components/nutrition/DailyMealLog";
import { DiaryDayNavigator } from "@/components/nutrition/DiaryDayNavigator";
import { NutritionPlanEditor } from "@/components/nutrition/NutritionPlanEditor";
import { DailyTargetBreakdown } from "@/components/nutrition/NutritionProgress";
import { useLocalDay } from "@/hooks/useLocalDay";
import { useClientNutrition } from "@/nutrition/nutritionStore";
import { getDailyNutrition } from "@/utils/nutrition";
import { workoutLibrary } from "@/workouts/workoutLibraryStore";
import { colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";

export default function ClientNutrition() {
  const { clientId } = useLocalSearchParams<{ clientId: string }>();
  return <ClientNutritionContent key={clientId} clientId={clientId} />;
}

function ClientNutritionContent({ clientId }: { clientId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { clients, loadStatus } = useCoachClientsState();
  const client = clients.find((item) => item.id === clientId);
  const data = useClientNutrition(clientId);
  const today = useLocalDay();
  const [date, setDate] = useState(today);
  const available = loadStatus === "ready" && client !== undefined && data !== undefined;
  const day = available ? getDailyNutrition(data.entries, date) : undefined;
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= layout.twoColumnWidth && !isCompactLayout(width, fontScale);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [preview, setPreview] = useState<"ready" | "opening" | "error">("ready");
  const pending = useRef(false);
  const active = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function openClientPreview() {
    if (pending.current) return;
    pending.current = true; setPreview("opening");
    try {
      await workoutLibrary.setPreviewClient(clientId);
      if (active.current) { setPreview("ready"); router.push({ pathname: "/client/home/nutrition", params: { date } }); }
    } catch { if (active.current) setPreview("error"); }
    finally { pending.current = false; }
  }
  return <ThemedBackground>
    <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.content, wide && styles.wide, { paddingBottom: insets.bottom + spacing.lg }]}
      stickyHeaderIndices={available && !editing ? [1] : undefined} keyboardShouldPersistTaps="handled">
      <View style={styles.section}>
        <SectionMasthead coach backLabel="Back to client profile" onBack={() => router.dismissTo({ pathname: "/coach-client/[clientId]", params: { clientId } })} />
        <PageTitle>{client && loadStatus === "ready" ? `Nutrition for ${client.name}` : "Client nutrition"}</PageTitle>
        <Text style={textStyles.meta}>Demo diary · changes stay in this app session.</Text>
      </View>
      {available && !editing && <View style={styles.sticky}>
        <DiaryDayNavigator date={date} today={today} clientName={client.name} onChange={setDate} />
      </View>}
      {loadStatus === "loading" ? <Text style={textStyles.body}>Loading demo client…</Text>
        : loadStatus === "error" ? <><Text accessibilityRole="alert" style={textStyles.body}>Could not load the client list.</Text>
          <BuilderButton label="Retry client list" onPress={reloadCoachClients} /></>
        : !available || !day ? <Text style={textStyles.body}>Nutrition is unavailable for this demo client.</Text>
        : editing ? <NutritionPlanEditor clientId={clientId} plan={data.plan} onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); setFeedback(`Nutrition plan saved for ${client.name}.`); }} /> : <>
          <View style={[styles.section, wide && styles.columns]}>
            <View style={wide && styles.column}><DailyMealLog day={day} /></View>
            <View style={[styles.card, wide && styles.column]}>
              <Text accessibilityRole="header" style={textStyles.section}>Daily targets &amp; intake</Text>
              <DailyTargetBreakdown totals={day.totals} goals={data.plan.targets} />
            </View>
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={textStyles.section}>Coach nutrition tips</Text>
            <Text style={textStyles.meta}>Current plan for {client.name} · applies to all days</Text>
            <Text style={textStyles.body}>{data.plan.tip || "No coach tips for this plan yet."}</Text>
            <BuilderButton label="Edit targets and tips" secondary onPress={() => { setEditing(true); setFeedback(""); }} />
            {!!feedback && <Text accessibilityLiveRegion="polite" style={textStyles.body}>{feedback}</Text>}
          </View>
          <BuilderButton label={preview === "opening" ? "Opening client preview…" : `Preview nutrition as ${client.name}`}
            disabled={preview === "opening"} secondary onPress={() => { void openClientPreview(); }} />
          {preview === "error" && <Text accessibilityRole="alert" style={textStyles.body}>The client preview could not be opened. Try again.</Text>}
        </>}
    </ScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.md, gap: spacing.md },
  wide: { maxWidth: layout.workspaceWidth },
  section: { gap: spacing.md },
  columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0 },
  sticky: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border },
  card: { backgroundColor: colors.surface, padding: spacing.md, gap: spacing.md, borderRadius: radii.card },
});
