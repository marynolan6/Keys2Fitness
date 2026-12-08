import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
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
  const insets = useSafeAreaInsets();
  const history = useClientWorkoutHistory();
  const clientId = history.client?.id ?? null;
  const goals = useGoals(clientId);
  const checkIns = useCheckIns(clientId);
  const records = history.status === "ready" ? liftRecords(history.entries, clientId) : undefined;
  const userId = useAccountId();

  return <ThemedBackground>
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <TabScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}>
        <SectionMasthead backLabel="Back to Progress" onBack={() => router.dismissTo("/client/progress")} />
        <PageTitle>Your goals</PageTitle>
        {accounts && userId && <AccountWeightTarget key={userId} userId={userId} {...accounts} />}
        {history.status === "error" && <>
          <Text accessibilityRole="alert" style={textStyles.body}>{clientId ? "Workout history could not be loaded." : "Demo goals could not be loaded."}</Text>
          <ActionButton secondary label={clientId ? "Retry workout history" : "Retry loading goals"} onPress={history.retry} />
        </>}
        {history.client ? <GoalManager key={history.client.id} initiallyAdding={action === "add"} clientId={history.client.id} clientName={history.client.name}
          goals={goals} checkIns={checkIns} records={records} /> : history.status !== "error" &&
          <Text style={textStyles.body}>{history.status === "unavailable" ? "Choose a demo client on Home to manage goals." : "Loading demo goals…"}</Text>}
      </TabScrollView>
    </KeyboardAvoidingView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
});
