import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { CurrentGoalCard } from "@/components/CurrentGoalCard";
import { ActionButton } from "@/components/ActionButton";
import { DashboardGreeting } from "@/components/DashboardGreeting";
import { AssignedWorkoutCard } from "@/components/AssignedWorkoutCard";
import { ThemedBackground } from "@/components/ThemedBackground";
import { K2FBrand } from "@/components/K2FBrand";
import { canPreviewWorkout, clientHomeWorkoutRows, resolveClientWorkout } from "@/workouts/workoutAssignmentLookup";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { DemoWorkoutClientPicker } from "@/components/DemoWorkoutClientPicker";
import { SymbolView } from "expo-symbols";
import { useCoachClients } from "@/clients/clientStore";
import { loadActiveWorkoutSession, loadWorkoutSession, type WorkoutSession } from "@/workouts/workoutSession";
import { withCheckIns } from "@/goals/goalProgress";
import { useGoals } from "@/goals/goalStore";
import { useCheckIns } from "@/checkins/checkInStore";
import { RecentMessagesWidget } from "@/components/RecentMessagesWidgetClient";
import { defaultProfile } from "@/profile/profile";
import { loadProfile } from "@/profile/profileStorage";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type HomeSessions = { clientId: string } & (
  | { status: "loading" | "error" }
  | { status: "ready"; active: WorkoutSession | null; assigned: WorkoutSession | null }
);

export default function ClientHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const firstGoal = useGoals()[0];
  const checkIns = useCheckIns();
  const currentGoal = firstGoal ? withCheckIns(firstGoal, checkIns) : null;
  const focused = useIsFocused();
  const library = useWorkoutLibraryState();
  const previewClientId = library.data.previewClientId;
  const clients = useCoachClients();
  const assignedWorkout = resolveClientWorkout(library.data, previewClientId);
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
          assignedWorkout ? loadWorkoutSession(assignedWorkout.id) : Promise.resolve(null),
        ]);
        if (active) setSessionState({ status: "ready", active: session, assigned, clientId: previewClientId });
      } catch {
        if (active) setSessionState({ status: "error", clientId: previewClientId });
      }
    }
    void refreshSession();
    return () => { active = false; };
  }, [assignedWorkout, focused, sessionRetry, library.status, library.data, previewClientId]);

  const sessions = sessionState.clientId === previewClientId ? sessionState : null;
  const workoutStatus = library.status === "ready" ? sessions?.status ?? "loading" : library.status;
  const restored = sessions?.status === "ready" ? sessions : null;
  const checkpoints = restored ? [restored.active, restored.assigned] : [];
  const workouts = clientHomeWorkoutRows(library.data, restored?.active?.workoutId);
  const openWorkout = (workoutId: string, resume: boolean) => router.push({
    pathname: "/client/home/workout/[workoutId]",
    params: { workoutId, ...(resume ? { resume: String(Date.now()) } : {}) },
  });
  return (
    <ThemedBackground variant="home">
      <ScrollView style={styles.screen} contentContainerStyle={[styles.screenContent, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.content}>
          <K2FBrand />
          <View style={styles.greeting}><DashboardGreeting name={greetingName} /></View>

          <View style={[styles.goalSection, styles.workoutList]}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Your assigned workouts</Text>
            <ActionButton secondary label="Workout calendar" onPress={() => router.push("/client/home/calendar")} />
            {workoutStatus === "error" && (
              <View style={styles.sessionFeedback}>
                <Text accessibilityRole="alert" style={styles.sessionError}>
                  {library.status === "error" ? library.error : "We couldn't check your saved workout. Please try again."}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Retry loading workout"
                  onPress={() => library.status === "error" ? void workoutLibrary.load() : setSessionRetry((current) => current + 1)}
                  style={({ pressed }) => [styles.retryButton, pressed && styles.retryPressed]}>
                  <Text style={styles.retryLabel}>Try again</Text>
                </Pressable>
              </View>
            )}
            {workoutStatus === "loading" ? (
              <Text accessibilityLiveRegion="polite" style={styles.subtitle}>Checking your workouts…</Text>
            ) : library.status === "ready" && (workouts.length ? workouts.map(({ workout, assignedAt }, index) => (
              <AssignedWorkoutCard key={workout.id} workout={workout} assignedAt={assignedAt} featured={index === 0 && !!restored}
                session={checkpoints.find((checkpoint) => checkpoint?.workoutId === workout.id)}
                onOpen={openWorkout} />
            )) : restored && <AssignedWorkoutCard workout={null} onOpen={openWorkout} />)}
          </View>

          <Pressable accessibilityRole="button" accessibilityLabel="Open nutrition" onPress={() => router.push("/client/home/nutrition")}
            style={({ pressed }) => [styles.nutrition, pressed && styles.nutritionPressed]}>
            <SymbolView name={{ ios: "fork.knife", android: "restaurant", web: "restaurant" }} size={spacing.lg} tintColor={colors.primaryDeep} />
            <View style={styles.nutritionText}><Text style={textStyles.label}>Nutrition</Text><Text style={textStyles.meta}>Daily targets and food log</Text></View>
            <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} size={spacing.lg} tintColor={colors.primaryDeep} />
          </Pressable>
          <View style={styles.goalSection}>
            <CurrentGoalCard
              goal={currentGoal}
              onViewProgress={() => router.push("/client/progress")}
              onMessageCoach={() => router.push("/client/messages")}
            />
          </View>

          {library.status === "ready" && <RecentMessagesWidget clientId={previewClientId} />}
          <DemoWorkoutClientPicker />
        </View>
      </ScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  workoutList: { gap: spacing.sm },
  nutrition: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.md, backgroundColor: colors.surface,
    minHeight: layout.minTouchTarget, padding: spacing.md, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border },
  nutritionPressed: { backgroundColor: colors.surfaceMuted },
  nutritionText: { flex: 1 },
  sessionFeedback: { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.md },
  sessionError: { color: colors.text, fontSize: typography.body },
  retryButton: { minHeight: layout.minTouchTarget, borderRadius: radii.button, justifyContent: "center", padding: spacing.md, backgroundColor: colors.primaryDark },
  retryPressed: { backgroundColor: colors.primaryDeep },
  retryLabel: { color: colors.surface, fontSize: typography.body, textAlign: "center", fontWeight: "700" },
  screen: {
    flex: 1,
  },
  screenContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  content: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
  },
  goalSection: {
    marginTop: spacing.md,
  },
  greeting: { marginTop: spacing.sm },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontWeight: "700",
    marginTop: spacing.xs,
  },
  sectionTitle: textStyles.eyebrow,
});
