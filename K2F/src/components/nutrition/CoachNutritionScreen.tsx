import { router, useIsFocused, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { ActionButton } from "@/components/ActionButton";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { useLocalDay } from "@/hooks/useLocalDay";
import { useClientNutrition } from "@/nutrition/nutritionStore";
import { colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";
import { diaryDateOrToday, getDailyNutrition } from "@/utils/nutrition";
import { workoutLibrary } from "@/workouts/workoutLibraryStore";
import { DailyMealLog } from "./DailyMealLog";
import { DiaryDayNavigator } from "./DiaryDayNavigator";
import { NutritionPlanEditor } from "./NutritionPlanEditor";
import { DailyTargetBreakdown } from "./NutritionProgress";

const routes = {
  overview: "/coach-client/[clientId]/nutrition-overview", diary: "/coach-client/[clientId]/nutrition",
  goals: "/coach-client/[clientId]/nutrition-goals", progress: "/coach-client/[clientId]/progress", profile: "/coach-client/[clientId]",
} as const;
type ViewName = "overview" | "diary" | "goals";
const titles = { overview: "Nutrition overview", diary: "Food diary", goals: "Nutrition goals" };

export function CoachNutritionScreen({ view }: { view: ViewName }) {
  const { clientId, date: requestedDay, from } = useLocalSearchParams<{ clientId: string; date?: string; from?: string }>();
  const focused = useIsFocused();
  const { clients, loadStatus } = useCoachClientsState();
  const client = loadStatus === "ready" ? clients.find((entry) => entry.id === clientId) : undefined;
  const data = useClientNutrition(clientId);
  const today = useLocalDay();
  const date = diaryDateOrToday(requestedDay, today);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const wide = view === "diary" && width >= layout.twoColumnWidth && !isCompactLayout(width, fontScale);
  const origin = from === "overview" || from === "diary" || from === "progress" ? from : "profile";
  const backLabel = { overview: "nutrition overview", diary: "food diary", progress: "progress review", profile: "client profile" }[origin];
  function link(to: ViewName | "progress"): Href { return { pathname: routes[to], params: { clientId, date, from: view } }; }
  function back() {
    if (!client && loadStatus === "ready") router.dismissTo("/coach/client_list");
    else if (origin === "profile") router.dismissTo({ pathname: routes.profile, params: { clientId } });
    else if (router.canGoBack()) router.back();
    else router.replace({ pathname: routes[origin], params: { clientId, date } });
  }
  const day = client && data && view !== "goals" ? getDailyNutrition(data.entries, date) : undefined;

  return <ThemedBackground><KeyboardAvoidingView style={styles.screen} enabled={view === "goals"} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView key={clientId} style={{ marginTop: insets.top }} contentContainerStyle={[styles.content, wide && styles.wide, { paddingBottom: insets.bottom + spacing.lg }]}
      stickyHeaderIndices={day ? [1] : undefined} keyboardShouldPersistTaps="handled">
      <View style={styles.section}>
        <SectionMasthead coach backLabel={!client && loadStatus === "ready" ? "Back to client list" : `Back to ${backLabel}`} onBack={back} />
        <PageTitle>{client ? `${titles[view]} for ${client.name}` : titles[view]}</PageTitle>
        <Text style={textStyles.meta}>Demo data · changes last for this app session.</Text>
      </View>
      {day && client && <View style={styles.sticky}>
        <DiaryDayNavigator date={date} today={today} clientName={client.name} onChange={(next) => router.setParams({ date: next })} />
      </View>}
      {loadStatus === "loading" ? <Text style={textStyles.body}>Loading demo client…</Text>
        : loadStatus === "error" ? <><Text accessibilityRole="alert" style={textStyles.body}>Could not load the client list.</Text>
          <ActionButton label="Retry client list" onPress={reloadCoachClients} /></>
        : !client || !data ? <Text style={textStyles.body}>Nutrition is unavailable for this demo client.</Text>
        : view === "goals" ? <NutritionPlanEditor key={client.id} clientId={client.id} plan={data.plan} onClose={back}
          onSaved={() => origin === "diary" || origin === "overview" ? back() : router.replace({ pathname: routes.overview, params: { clientId, date, from: origin } })} />
        : day && <>
          <View style={[styles.section, wide && styles.columns]}>
            {view === "diary" && <View style={wide && styles.column}><DailyMealLog day={day} /></View>}
            <View style={[styles.card, wide && styles.column]}>
              <Text accessibilityRole="header" style={textStyles.section}>Daily targets &amp; intake</Text>
              {view === "overview" && <>
                <ActionButton label="Edit nutrition goals" onPress={() => router.push(link("goals"))} />
                {day.count === 0 && <Text style={textStyles.body}>No food logged for this day.</Text>}
              </>}
              {data.plan.revision > 0 && <Text accessibilityLiveRegion="polite" style={textStyles.meta}>Nutrition plan saved for {client.name}.</Text>}
              <DailyTargetBreakdown totals={day.totals} goals={data.plan.targets} calorieUnit={view === "overview" ? "kcal" : "cal"} />
            </View>
          </View>
          {view === "diary" ? <View style={styles.card}>
            <Text accessibilityRole="header" style={textStyles.section}>Coach nutrition tips</Text>
            <Text style={textStyles.meta}>Current plan for {client.name} · applies to all days</Text>
            <Text style={textStyles.body}>{data.plan.tip || "No coach tips for this plan yet."}</Text>
            <ActionButton label="Edit targets and tips" secondary onPress={() => router.push(link("goals"))} />
          </View> : <>
            <ActionButton label="View food diary" secondary onPress={() => router.push(link("diary"))} />
            <ActionButton label="Review progress" secondary onPress={() => origin === "progress" ? back() : router.push(link("progress"))} />
          </>}
          {focused && <ClientPreview key={client.id} clientId={client.id} name={client.name} date={date} />}
        </>}
    </ScrollView>
  </KeyboardAvoidingView></ThemedBackground>;
}

function ClientPreview({ clientId, name, date }: { clientId: string; name: string; date: string }) {
  const [status, setStatus] = useState<"ready" | "opening" | "error">("ready");
  const pending = useRef(false);
  const active = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function open() {
    if (pending.current) return;
    pending.current = true; setStatus("opening");
    try {
      await workoutLibrary.setPreviewClient(clientId);
      if (active.current) { setStatus("ready"); router.push({ pathname: "/client/home/nutrition", params: { date } }); }
    } catch { if (active.current) setStatus("error"); }
    finally { pending.current = false; }
  }
  return <>
    <ActionButton label={status === "opening" ? "Opening client preview…" : `Preview nutrition as ${name}`} secondary disabled={status === "opening"} onPress={open} />
    {status === "error" && <Text accessibilityRole="alert" style={textStyles.body}>The client preview could not be opened. Try again.</Text>}
  </>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.md, gap: spacing.md },
  wide: { maxWidth: layout.workspaceWidth }, section: { gap: spacing.md }, columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0 }, sticky: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border },
  card: { backgroundColor: colors.surface, padding: spacing.md, gap: spacing.md, borderRadius: radii.card },
});
