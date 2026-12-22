import { router, useLocalSearchParams } from "expo-router";
import { useRef } from "react";
import { StyleSheet, Text, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCheckIns } from "@/checkins/checkInStore";
import { AccountWeightTarget } from "@/components/AccountWeightTarget";
import { ActionButton } from "@/components/ActionButton";
import { GoalManager } from "@/components/GoalManager";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { TabScrollView } from "@/components/TabScrollView";
import { ThemedBackground } from "@/components/ThemedBackground";
import { useGoals } from "@/goals/goalStore";
import { liftRecords } from "@/goals/liftRecords";
import { useAccountId } from "@/hooks/useAccountId";
import { accounts } from "@/lib/firebase";
import { useClientWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { layout, spacing, textStyles } from "@/theme";

export default function GoalsScreen() {
  const { action } = useLocalSearchParams<{ action?: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const history = useClientWorkoutHistory();
  const clientId = history.client?.id ?? null;
  const goals = useGoals(clientId);
  const checkIns = useCheckIns(clientId);
  const records = history.status === "ready" ? liftRecords(history.entries, clientId) : undefined;
  const userId = useAccountId();

  return <ThemedBackground>
      <TabScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}>
        <SectionMasthead backLabel="Back to Progress" onBack={() => router.dismissTo("/client/progress")} />
        <PageTitle>Your goals</PageTitle>
        {accounts && userId && <AccountWeightTarget key={userId} userId={userId} {...accounts} />}
        {history.status === "error" && <>
          <Text accessibilityRole="alert" style={textStyles.body}>{clientId ? "Workout history could not be loaded." : "Demo goals could not be loaded."}</Text>
          <ActionButton secondary label={clientId ? "Retry workout history" : "Retry loading goals"} onPress={history.retry} />
        </>}
        {history.client ? <GoalManager key={history.client.id} initiallyAdding={action === "add"} clientId={history.client.id} clientName={history.client.name}
          reveal={() => scroll.current?.scrollTo({ y: 0, animated: false })} goals={goals} checkIns={checkIns} records={records} /> : history.status !== "error" &&
          <Text style={textStyles.body}>{history.status === "unavailable" ? "Choose a demo client on Home to manage goals." : "Loading demo goals…"}</Text>}
      </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
});
