import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TabScrollView } from "@/components/TabScrollView";

import { CurrentGoalCard } from "@/components/CurrentGoalCard";
import { ActionButton } from "@/components/ActionButton";
import { DashboardGreeting } from "@/components/DashboardGreeting";
import { DashboardGrid } from "@/components/DashboardGrid";
import { AssignedWorkoutCard } from "@/components/AssignedWorkoutCard";
import { ThemedBackground } from "@/components/ThemedBackground";
import { K2FBrand } from "@/components/K2FBrand";
import { canPreviewWorkout, clientHomeWorkouts } from "@/workouts/workoutAssignmentLookup";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { DemoWorkoutClientPicker } from "@/components/DemoWorkoutClientPicker";
import { useLocalDay } from "@/hooks/useLocalDay";
import { useCoachClients } from "@/clients/clientStore";
import { loadActiveWorkoutSession, loadWorkoutSession, type WorkoutSession } from "@/workouts/workoutSession";
import { withGoalReadings } from "@/goals/goalProgress";
import { liftRecords } from "@/goals/liftRecords";
import { useWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { useGoals } from "@/goals/goalStore";
import { useCheckIns } from "@/checkins/checkInStore";
import { useMessages } from "@/messages/messageStore";
import { isUnreadFor } from "@/messages/mockMessageCoachClient";
import { defaultProfile } from "@/profile/profile";
import { loadProfile } from "@/profile/profileStorage";
import { card } from "@/surfaces";
import { pageContent, spacing, textStyles } from "@/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashboardHero } from "@/components/DashboardHero";

type HomeSessions = { clientId: string } & (
  | { status: "loading" | "error" }
  | { status: "ready"; active: WorkoutSession | null; assigned: WorkoutSession | null }
);

export default function ClientHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const library = useWorkoutLibraryState();
  const previewClientId = library.data.previewClientId;
  const checkIns = useCheckIns(previewClientId);
  const firstGoal = useGoals(library.status === "ready" ? previewClientId : null)[0];
  const history = useWorkoutHistory(firstGoal?.type === "lift-pr" ? previewClientId : null);
  const records = firstGoal?.type === "lift-pr" && history.status === "ready" ? liftRecords(history.entries, previewClientId) : undefined;
  const currentGoal = firstGoal ? withGoalReadings(firstGoal, checkIns, records) : null;
  const clients = useCoachClients();
  const today = useLocalDay();
  const assignedId = library.data.assignments.find((copy) => copy.clientId === previewClientId && copy.workout.scheduledDate === today)?.id;
  const unread = useMessages().filter((m) => m.clientId === previewClientId && isUnreadFor(m, "client")).length;
  const [firstName, setFirstName] = useState(defaultProfile.fullName.split(" ")[0]);
  const greetingName = previewClientId === "1" ? firstName : clients.find((client) => client.id === previewClientId)?.name.split(" ")[0] || "Client";
  const [sessionState, setSessionState] = useState<HomeSessions>({ status: "loading", clientId: previewClientId });
  const [sessionRetry, setSessionRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    loadProfile()
      .then((saved) => {
        if (active) setFirstName(saved.fullName.trim().split(/\s+/)[0]);
      })
      .catch(() => {
        if (active) setFirstName(defaultProfile.fullName.split(" ")[0]);
      });
    return () => { active = false; };
  }, []));

  useEffect(() => {
    if (!focused || library.status !== "ready") return;
    let active = true;
    async function refreshSession() {
      setSessionState({ status: "loading", clientId: previewClientId });
      try {
        const [session, assigned] = await Promise.all([
          loadActiveWorkoutSession((id) => canPreviewWorkout(library.data, id, previewClientId)),
          assignedId ? loadWorkoutSession(assignedId) : Promise.resolve(null),
        ]);
        if (active) setSessionState({ status: "ready", active: session, assigned, clientId: previewClientId });
      } catch {
        if (active) setSessionState({ status: "error", clientId: previewClientId });
      }
    }
    void refreshSession();
    return () => { active = false; };
  }, [assignedId, focused, sessionRetry, library.status, library.data, previewClientId]);

  const sessions = sessionState.clientId === previewClientId ? sessionState : null;
  const workoutStatus = library.status === "ready" ? sessions?.status ?? "loading" : library.status;
  const restored = sessions?.status === "ready" ? sessions : null;
  const checkpoints = restored ? [restored.active, restored.assigned] : [];
  const { featured, otherActive } = clientHomeWorkouts(library.data, restored?.active?.workoutId, today);
  const openWorkout = (workoutId: string, resume: boolean) => router.push({
    pathname: "/client/home/workout/[workoutId]",
    params: { workoutId, ...(resume ? { resume: String(Date.now()) } : {}) },
  });
  return (
    <ThemedBackground variant="home">
      <TabScrollView contentContainerStyle={[pageContent, { paddingTop: insets.top + spacing.md }]}>
        <K2FBrand />

        {/* Connect the greeting and profile picture to the current client */}
        <DashboardGreeting
          key={previewClientId}
          name={greetingName}
          clientId={previewClientId}
        />

          <View style={styles.workoutList}>
            {workoutStatus === "error" ? (
              <View style={styles.sessionFeedback}>
                <Text accessibilityRole="alert" style={textStyles.body}>
                  {library.status === "error" ? library.error : "We couldn't check your saved workout. Please try again."}
                </Text>
                <ActionButton label="Try again" accessibilityLabel="Retry loading workout"
                  onPress={() => library.status === "error" ? void workoutLibrary.load() : setSessionRetry((current) => current + 1)} />
              </View>
            ) : workoutStatus === "loading" ? <Text accessibilityLiveRegion="polite" style={textStyles.meta}>Checking your workouts…</Text> : <>
      {/* Keep the existing workout functionality when a workout is assigned. */}
      {featured ? (
        <AssignedWorkoutCard
          workout={featured}
          session={checkpoints.find(
            (s) => s?.workoutId === featured.id
          )}
          onOpen={openWorkout}
        />
      ) : (
        <DashboardHero
          label="TODAY'S WORKOUT"
          title="Rest day."
          description="No workout scheduled today."
          actionLabel="View workout calendar"
          onPress={() =>
            router.push("/client/home/calendar")
          }
        />
      )}            
      {otherActive && <ActionButton secondary label={`Continue ${otherActive.title}`} onPress={() => openWorkout(otherActive.id, true)} />}
            </>}
          </View>

          <CurrentGoalCard goal={currentGoal} recordsUnavailable={firstGoal?.type === "lift-pr" && !records}
            onViewProgress={() => router.push("/client/progress")} onMessageCoach={() => router.push("/client/messages")} />

          <Text
            accessibilityRole="header"
            style={textStyles.section}
          >
            Quick access
          </Text>

          <DashboardGrid role="client" tiles={[
            { id: "messages", title: "Messages", summary: library.status !== "ready" || !unread ? "Chat with your coach" : `${unread} unread ${unread === 1 ? "message" : "messages"}`,
              action: "Open recent messages", onPress: () => router.push("/client/messages") },
            { id: "nutrition", title: "Nutrition", summary: "Daily food log", action: "Open nutrition", onPress: () => router.push("/client/home/nutrition") },
            { id: "calendar", title: "Calendar", summary: "Workout schedule", action: "Open workout calendar", onPress: () => router.push("/client/home/calendar") },
            { id: "history", title: "Workout history", summary: "Recorded sets", action: "Open workout history", onPress: () => router.push("/client/history") },
          ]} />
          <DemoWorkoutClientPicker />
      </TabScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  workoutList: { gap: spacing.sm },
  sessionFeedback: { ...card, gap: spacing.md },
});
