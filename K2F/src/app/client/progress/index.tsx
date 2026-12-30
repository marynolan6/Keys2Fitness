import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, Text, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountWeightHistory } from "@/checkins/AccountWeightHistory";
import { useCheckIns } from "@/checkins/checkInStore";
import { sampleCheckInAsOf } from "@/checkins/mockCheckIns";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CheckInHistory } from "@/components/CheckInHistory";
import { GoalRingsOverview } from "@/components/GoalRingsOverview";
import { PopCard } from "@/components/Motion";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { TabScrollView } from "@/components/TabScrollView";
import { ThemedBackground } from "@/components/ThemedBackground";
import { WeightProgressChart } from "@/components/WeightProgressChart";
import { WorkoutHistorySection } from "@/components/WorkoutHistorySection";
import { activeWeightGoal } from "@/goals/goalProgress";
import { useGoals } from "@/goals/goalStore";
import { liftRecords } from "@/goals/liftRecords";
import { useAccountId } from "@/hooks/useAccountId";
import { accounts } from "@/lib/firebase";
import { useClientWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { ProgressPhotoSection } from "@/progressPhotos/ProgressPhotoSection";
import { card } from "@/surfaces";
import { pageContent, spacing, textStyles } from "@/theme";
import { localDateString } from "@/utils/calendarDate";

export default function Progress() {
  const insets = useSafeAreaInsets();
  const history = useClientWorkoutHistory();
  const clientId = history.client?.id ?? null;
  const goals = useGoals(clientId);
  const checkIns = useCheckIns(clientId);
  const records = history.status === "ready" ? liftRecords(history.entries, clientId) : undefined;
  const chartThrough = checkIns.reduce((latest, { date }) => date > latest ? date : latest, sampleCheckInAsOf);
  const userId = useAccountId();
  const scroll = useRef<ScrollViewInstance>(null);
  const reveal = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const chart = <WeightProgressChart checkIns={checkIns} through={chartThrough} goal={activeWeightGoal(goals, localDateString())} />;

  // Keep the check-in action and its reveal target intact. Show goals next,
  // before the weight graph and photo history.
  const goalsCard = <PopCard key={clientId ?? "no-client"} style={styles.goals}>{() => <>
    <Text accessibilityRole="header" style={textStyles.section}>Your goals</Text>
    {history.client ? <>
      <Text style={textStyles.meta}>{goals.length} {goals.length === 1 ? "goal" : "goals"} · Demo: {history.client.name}</Text>
      <GoalRingsOverview goals={goals} checkIns={checkIns} records={records} />
    </> : <Text style={textStyles.meta}>{history.status === "loading" ? "Loading demo goals…" : "Demo goals unavailable."}</Text>}
    <ActionRow>
      <ActionButton label="View goals" secondary={!goals.length} onPress={() => router.push("/client/progress/goals")} />
      <ActionButton label="Add goal" secondary={goals.length > 0} disabled={!clientId}
        onPress={() => router.push({ pathname: "/client/progress/goals", params: { action: "add" } })} />
    </ActionRow>
  </>}</PopCard>;

  return <ThemedBackground>
      <TabScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + spacing.sm, spacing.xl) }]}>
        <K2FBrand /><PageTitle style={styles.title}>Your Progress</PageTitle>
        {accounts ? <>
          <AccountWeightHistory key={userId ?? "signed-out"} userId={userId} reveal={reveal} {...accounts} />
          {goalsCard}
          {chart}
        </> : clientId ? <CheckInHistory key={clientId} clientId={clientId} checkIns={checkIns} reveal={reveal}>
          <>{goalsCard}{chart}</>
        </CheckInHistory> : <>
          <Text style={textStyles.meta}>{history.status === "loading" ? "Loading check-ins…" : "Choose a demo client on Home to add a check-in."}</Text>
          {goalsCard}
        </>}
        <ProgressPhotoSection client={history.client} loading={history.status === "loading"} />
        <WorkoutHistorySection history={history} />
      </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { ...pageContent, gap: 0 },
  title: { marginTop: spacing.sm },
  goals: { ...card, marginBottom: spacing.md, gap: spacing.sm },
});
