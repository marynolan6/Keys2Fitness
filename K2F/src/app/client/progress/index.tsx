import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountWeightHistory } from "@/checkins/AccountWeightHistory";
import { useCheckIns } from "@/checkins/checkInStore";
import { sampleCheckInAsOf } from "@/checkins/mockCheckIns";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CheckInHistory } from "@/components/CheckInHistory";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { TabScrollView } from "@/components/TabScrollView";
import { ThemedBackground } from "@/components/ThemedBackground";
import { WeightProgressChart } from "@/components/WeightProgressChart";
import { WorkoutHistorySection } from "@/components/WorkoutHistorySection";
import { activeWeightGoal } from "@/goals/goalProgress";
import { useGoals } from "@/goals/goalStore";
import { useAccountId } from "@/hooks/useAccountId";
import { accounts } from "@/lib/firebase";
import { useClientWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { ProgressPhotoSection } from "@/progressPhotos/ProgressPhotoSection";
import { colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";
import { localDateString } from "@/utils/calendarDate";

export default function Progress() {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const history = useClientWorkoutHistory();
  const clientId = history.client?.id ?? null;
  const goals = useGoals(clientId);
  const checkIns = useCheckIns(clientId);
  const chartThrough = checkIns.reduce((latest, { date }) => date > latest ? date : latest, sampleCheckInAsOf);
  const userId = useAccountId();
  const scroll = useRef<ScrollViewInstance>(null);
  const reveal = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const chart = <WeightProgressChart checkIns={checkIns} through={chartThrough} goal={activeWeightGoal(goals, localDateString())} />;

  return <ThemedBackground>
      <TabScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + spacing.sm, spacing.xl) }]}>
        <K2FBrand /><PageTitle style={styles.title}>Your Progress</PageTitle>
        {accounts ? <>
          <AccountWeightHistory key={userId ?? "signed-out"} userId={userId} reveal={reveal} {...accounts} />
          {chart}
        </> : clientId ? <CheckInHistory key={clientId} clientId={clientId} checkIns={checkIns} reveal={reveal}>{chart}</CheckInHistory>
          : <Text style={textStyles.meta}>{history.status === "loading" ? "Loading check-ins…" : "Choose a demo client on Home to add a check-in."}</Text>}
        <ProgressPhotoSection client={history.client} loading={history.status === "loading"} />
        <View style={[styles.goals, isCompactLayout(width, fontScale) && styles.compactGoals]}>
          <Text accessibilityRole="header" style={textStyles.section}>Your goals</Text>
          {history.client ? <>
            <Text style={textStyles.meta}>{goals.length} {goals.length === 1 ? "goal" : "goals"} · Demo: {history.client.name}</Text>
            <Text style={textStyles.label}>{goals.length ? `Current: ${goals[0].title}` : "No goals yet."}</Text>
          </> : <Text style={textStyles.meta}>{history.status === "loading" ? "Loading demo goals…" : "Demo goals unavailable."}</Text>}
          <ActionRow>
            <ActionButton label="View goals" secondary={!goals.length} onPress={() => router.push("/client/progress/goals")} />
            <ActionButton label="Add goal" secondary={goals.length > 0} disabled={!clientId}
              onPress={() => router.push({ pathname: "/client/progress/goals", params: { action: "add" } })} />
          </ActionRow>
        </View>
        <WorkoutHistorySection history={history} />
      </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg },
  title: { marginTop: spacing.sm },
  goals: { alignSelf: "stretch", backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, marginBottom: spacing.md, gap: spacing.sm },
  compactGoals: { padding: spacing.md },
});
