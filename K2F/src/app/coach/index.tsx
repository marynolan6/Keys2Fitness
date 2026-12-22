import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { getActiveClients } from "@/clients/mockClients";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CoachDashboardPanel, type CoachPanel } from "@/components/CoachDashboardPanel";
import { DashboardGreeting } from "@/components/DashboardGreeting";
import { DashboardGrid } from "@/components/DashboardGrid";
import { K2FBrand } from "@/components/K2FBrand";
import { TabScrollView } from "@/components/TabScrollView";
import { ThemedBackground } from "@/components/ThemedBackground";
import { useRecentClientActivity } from "@/hooks/useRecentClientActivity";
import { accounts } from "@/lib/firebase";
import { useMessages } from "@/messages/messageStore";
import { isUnreadFor } from "@/messages/mockMessageCoachClient";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { formatVideoDate } from "@/videoReviews/videoReview";
import { useVideoReviewQueue } from "@/videoReviews/videoReviewStore";

const count = (value: number, singular: string) => `${value} ${singular}${value === 1 ? "" : "s"}`;

export default function CoachHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [panel, setPanel] = useState<CoachPanel | null>(null);
  const [name, setName] = useState("Coach");
  useEffect(() => accounts ? onAuthStateChanged(accounts.auth, (user) => setName(user?.displayName?.trim().split(/\s+/)[0] || "Coach")) : undefined, []);

  const { loadStatus, clients } = useCoachClientsState();
  const activeClients = getActiveClients(clients);
  const { pending } = useVideoReviewQueue();
  const oldest = pending[0];
  const pendingLabel = count(pending.length, "pending video");
  const messages = useMessages().filter((m) => isUnreadFor(m, "coach"))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const { status, activities } = useRecentClientActivity(clients);
  const activitySummary = status === "loading" ? "Loading client activity…" : status === "error" ? "Client activity could not be loaded." :
    activities.length ? `${count(activities.length, "workout")} in the last 7 days` : "No workouts in the last 7 days.";

  return <ThemedBackground variant="home">
    <TabScrollView overScrollMode="never" bounces={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}>
      <K2FBrand coach />
      <DashboardGreeting name={name} />
      <View style={styles.inbox}>
        <Text style={textStyles.eyebrow}>FORM CHECK INBOX</Text>
        <Text accessibilityRole="header" style={textStyles.page}>{oldest ? pendingLabel : "All caught up"}</Text>
        <Text style={textStyles.body}>{oldest ? `${oldest.clientName} · ${oldest.title}` : "There are no form checks waiting for feedback."}</Text>
        {oldest && <>
          <Text style={textStyles.meta}>Oldest submission · {formatVideoDate(oldest.submittedAt)}</Text>
          <ActionButton label="Review oldest video" onPress={() => router.push({ pathname: "/coach-videos/[videoId]", params: { videoId: oldest.id } })} />
        </>}
      </View>
      <Text accessibilityRole="header" style={textStyles.section}>Coach Dashboard</Text>
      <DashboardGrid role="coach" tiles={[
        { id: "videos", title: "Video reviews", summary: pendingLabel,
          action: `Open video reviews, ${pendingLabel}`, onPress: () => router.push("/coach-videos") },
        { id: "messages", title: "Recent Messages", summary: count(messages.length, "unread message"),
          action: "View recent messages", onPress: () => setPanel("messages") },
        { id: "clients", title: "Active Clients", summary: loadStatus === "loading" ? "Loading clients…" : loadStatus === "error" ? "Could not load clients. Tap to retry." : count(activeClients.length, "active client"),
          loading: loadStatus === "loading", action: loadStatus === "error" ? "Retry clients" : "Open active client list",
          onPress: loadStatus === "error" ? reloadCoachClients : () => setPanel("clients") },
        { id: "activity", title: "Client Activity", summary: activitySummary, action: "View recent activity", onPress: () => setPanel("activity") },
      ]} />
      <ActionRow>
        <ActionButton label="Workout Library" secondary onPress={() => router.navigate("/coach/workouts")} />
        <ActionButton label="Check-ins" secondary onPress={() => router.push("/coach-checkins")} />
      </ActionRow>
    </TabScrollView>
    {panel && <CoachDashboardPanel panel={panel} clients={activeClients} messages={messages} activities={activities}
      activitySummary={activitySummary} onClose={() => setPanel(null)} onClient={(clientId) => router.push(panel === "messages"
        ? { pathname: "/coach-client/[clientId]/conversation", params: { clientId, from: "dashboard" } }
        : { pathname: "/coach-client/[clientId]", params: { clientId } })} />}
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
  inbox: { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderLeftWidth: spacing.xs, borderLeftColor: colors.primaryDark },
});
