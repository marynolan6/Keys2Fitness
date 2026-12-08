import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { coachCheckIns } from "@/checkins/coachCheckIns";
import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { getActiveClients } from "@/clients/mockClients";
import { DashboardGrid } from "@/components/DashboardGrid";
import { CoachDashboardPanel, type CoachPanel } from "@/components/CoachDashboardPanel";
import { DashboardGreeting } from "@/components/DashboardGreeting";
import { K2FBrand } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { ActionButton } from "@/components/ActionButton";
import { useRecentClientActivity } from "@/hooks/useRecentClientActivity";
import { accounts } from "@/lib/firebase";
import { isUnreadFor } from "@/messages/mockMessageCoachClient";
import { useMessages } from "@/messages/messageStore";
import { colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";
import { formatVideoDate, splitByStatus } from "@/videoReviews/videoReview";
import { useVideoSubmissions } from "@/videoReviews/videoReviewStore";
import { useCoachNotifications, type CoachNotification, } from "@/notifications/coachNotifications";
const count = (value: number, singular: string) => `${value} ${singular}${value === 1 ? "" : "s"}`;
function formatNotificationTime(timestamp: string | number) { return new Date(timestamp).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", }); }

export default function CoachHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= layout.twoColumnWidth && !isCompactLayout(width, fontScale);
  const [panel, setPanel] = useState<CoachPanel | null>(null);
  const [name, setName] = useState("Coach");
  useEffect(() => accounts ? onAuthStateChanged(accounts.auth, (user) => setName(user?.displayName?.trim().split(/\s+/)[0] || "Coach")) : undefined, []);

  const { loadStatus, clients } = useCoachClientsState();
  const activeClients = getActiveClients(clients);
  const videos = useVideoSubmissions();
  const { pending } = splitByStatus(videos);
  const oldest = pending[0];
  const allMessages = useMessages();
  const messages = allMessages.filter((m) => isUnreadFor(m, "coach"))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const { status, activities } = useRecentClientActivity(clients);
  const { notifications, unreadCount, markRead } = useCoachNotifications({ messages: allMessages, videos, activities, activityStatus: status });
  const activitySummary = status === "loading" ? "Loading client activity…" : status === "error" ? "Client activity could not be loaded." :
    activities.length ? `${count(activities.length, "workout")} in the last 7 days` : "No workouts in the last 7 days.";
  const latest = coachCheckIns[0];
  const openNotification = (
    notification: CoachNotification,
  ) => {
    markRead(notification.id);

    if (notification.target.kind === "conversation") {
      router.push({
        pathname: "/coach-client/[clientId]/conversation",
        params: { clientId: notification.target.id, from: "dashboard" },
      });
      return;
    }

    if (notification.target.kind === "video") {
      router.push({
        pathname: "/coach-videos/[videoId]",
        params: { videoId: notification.target.id },
      });
      return;
    }

    router.push({
      pathname: "/coach-client/[clientId]",
      params: { clientId: notification.target.id },
    });
  };
  return <ThemedBackground variant="home">
    <TabScrollView contentContainerStyle={[styles.content, wide && styles.wide, { paddingTop: insets.top + spacing.md }]}>
      <K2FBrand coach />
      <DashboardGreeting name={name} />
      <View style={[styles.workspace, wide && styles.columns]}>
        <View style={[styles.workspace, wide && styles.column]}>
          <View style={styles.inbox}>
            <Text style={textStyles.eyebrow}>FORM CHECK INBOX</Text>
            <Text accessibilityRole="header" style={textStyles.page}>{oldest ? count(pending.length, "pending video") : "All caught up"}</Text>
            <Text style={textStyles.body}>{oldest ? `${oldest.clientName} · ${oldest.title}` : "There are no form checks waiting for feedback."}</Text>
            {oldest && <><Text style={textStyles.meta}>Oldest submission · {formatVideoDate(oldest.submittedAt)}</Text>
              <ActionButton label="Review oldest video" onPress={() => router.push({ pathname: "/coach-videos/[videoId]", params: { videoId: oldest.id } })} />
            </>}
          </View>
          <Text accessibilityRole="header" style={styles.heading}>Coach Dashboard</Text>
          <DashboardGrid role="coach" tiles={[
            {
              id: "videos", title: "Video reviews", summary: "Open full queue",
              action: "View videos to review", onPress: () => router.push("/coach-videos")
            },
            {
              id: "messages", title: "Recent Messages", summary: count(messages.length, "unread message"),
              action: "View recent messages", onPress: () => setPanel("messages")
            },
            {
              id: "clients", title: "Active Clients", summary: loadStatus === "loading" ? "Loading clients…" : loadStatus === "error" ? "Could not load clients. Tap to retry." : count(activeClients.length, "active client"),
              loading: loadStatus === "loading",
              action: loadStatus === "error" ? "Retry clients" : "Open active client list", onPress: loadStatus === "error" ? reloadCoachClients : () => setPanel("clients")
            },
            { id: "activity", title: "Client Activity", summary: activitySummary, action: "View recent activity", onPress: () => setPanel("activity") },
          ]} />

          <View style={styles.notificationsPanel}>
            <View style={styles.notificationsHeader}>
              <Text accessibilityRole="header" style={styles.heading}>Notifications</Text>

              <Text style={styles.unreadCount}>
                {unreadCount} unread
              </Text>
            </View>

            {notifications.length === 0 ? (
              <Text style={styles.emptyNotifications}>
                No notifications yet.
              </Text>
            ) : (
              <ScrollView
                style={styles.notificationsScroll}
                contentContainerStyle={styles.notificationsContent}
                showsVerticalScrollIndicator
                nestedScrollEnabled
              >
                {notifications.map((notification) => (
                  <Pressable
                    key={notification.id}
                    accessibilityRole="button" accessibilityLabel={`${notification.read ? "Read" : "Unread"} ${notification.type} notification for ${notification.clientName}: ${notification.body}`}
                    onPress={() => openNotification(notification)}
                    style={({ pressed }) => [
                      styles.notificationRow,
                      !notification.read && styles.unreadNotification,
                      pressed && styles.notificationPressed,
                    ]}
                  >
                    <View style={styles.notificationInfo}>
                      <View style={styles.notificationTopRow}>
                        <Text
                          style={[
                            styles.notificationClient,
                            !notification.read &&
                            styles.unreadNotificationText,
                          ]}
                        >
                          {notification.clientName}
                        </Text>

                        <Text style={styles.notificationType}>
                          {notification.type}
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.notificationTitle,
                          !notification.read &&
                          styles.unreadNotificationText,
                        ]}
                      >
                        {notification.title}
                      </Text>

                      <Text style={styles.notificationBody}>
                        {notification.body}
                      </Text>

                      <Text style={styles.notificationTime}>
                        {formatNotificationTime(notification.createdAt)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
        <View style={[styles.workspace, wide && styles.column]}>
          <View style={styles.checkIn}>
            <Text accessibilityRole="header" style={styles.heading}>Latest check-in</Text>
            {latest ? <>
              <Text style={styles.meta}>Demo check-in · {latest.date}</Text>
              <Text style={styles.name}>{latest.clientName}</Text>
              {latest.workoutsCompleted != null && latest.workoutsScheduled != null &&
                <Text style={styles.body}>{latest.workoutsCompleted} of {latest.workoutsScheduled} scheduled workouts completed</Text>}
              {latest.notes ? <Text style={styles.body}>{latest.notes}</Text> : null}
            </> : <Text style={styles.body}>No client check-ins yet.</Text>}
            <ActionButton label="View Recent Check-ins →" secondary onPress={() => router.push("/coach-checkins")} />
          </View>
          <ActionButton label="Open workout library" secondary onPress={() => router.push("/coach/workouts")} />
        </View>
      </View>
    </TabScrollView>
    {panel && <CoachDashboardPanel panel={panel} clients={activeClients} messages={messages} activities={activities}
      activitySummary={activitySummary} onClose={() => setPanel(null)}
      onClient={(clientId) => router.push({ pathname: "/coach-client/[clientId]", params: { clientId } })} />}
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
  workspace: { gap: spacing.md },
  wide: { maxWidth: layout.workspaceWidth },
  columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0 },
  inbox: {
    backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderLeftWidth: spacing.xs, borderLeftColor: colors.primaryDark
  },
  heading: textStyles.section,
  checkIn: { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.sm },
  name: textStyles.label,
  body: textStyles.body,
  meta: textStyles.meta,
  notificationsPanel: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.sm,
  },

  notificationsHeader: {
    flexDirection: "row",
    flexWrap: "wrap", gap: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
  },

  unreadCount: {
    ...textStyles.label, color: colors.primaryDark,
  },

  notificationsScroll: {
    maxHeight: 260,
  },

  notificationsContent: {
    gap: spacing.xs,
  },

  notificationRow: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.card,
    padding: spacing.sm,
  },

  unreadNotification: {
    backgroundColor: colors.surfaceMuted,
  },

  notificationPressed: {
    opacity: 0.65,
  },

  notificationInfo: {
    gap: spacing.xs,
  },

  notificationTopRow: {
    flexDirection: "row",
    flexWrap: "wrap", gap: spacing.xs,
    justifyContent: "space-between",
    alignItems: "center",
  },

  notificationClient: textStyles.label,

  unreadNotificationText: {
    fontWeight: "800",
  },

  notificationType: {
    ...textStyles.eyebrow,
    textTransform: "capitalize",
  },

  notificationTitle: textStyles.label,
  notificationBody: textStyles.meta,
  notificationTime: textStyles.meta,

  emptyNotifications: {
    color: colors.textMuted,
    paddingVertical: spacing.md,
    textAlign: "center",
  },
});
