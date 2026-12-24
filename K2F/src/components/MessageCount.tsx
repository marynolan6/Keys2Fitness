import { StyleSheet, Text, View } from "react-native";
import { isUnreadFor, type MessageViewer } from "@/messages/mockMessageCoachClient";
import { useMessages } from "@/messages/messageStore";
import { useRestoreClientReadMarkers } from "@/messages/MessageReadState";
import { useWorkoutLibraryState } from "@/workouts/workoutLibraryStore";
import { actionColors, colors, navigation, spacing } from "@/theme";

export function MessageCount({ viewer }: { viewer: MessageViewer }) {
  const library = useWorkoutLibraryState();
  const clientId = viewer === "client" && library.status === "ready" ? library.data.previewClientId : undefined;
  useRestoreClientReadMarkers(clientId);
  const unreadCount = useMessages().filter((message) =>
    (viewer === "coach" || message.clientId === clientId) && isUnreadFor(message, viewer),
  ).length;

  if (unreadCount === 0) return null;

  return (
    <View style={styles.badge}>
      <Text numberOfLines={1} style={styles.badgeText}>{unreadCount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute", right: "50%", marginRight: -(spacing.md + spacing.xs), top: -spacing.xs,
    minHeight: navigation.badgeSize, minWidth: navigation.badgeSize, paddingHorizontal: spacing.xs,
    alignItems: "center", justifyContent: "center", backgroundColor: actionColors.primary.fill,
    borderColor: colors.surface, borderRadius: navigation.pillRadius, borderWidth: 1,
  },
  badgeText: { color: actionColors.primary.ink, fontSize: navigation.badgeTextSize, fontWeight: "700", textAlign: "center", fontVariant: ["tabular-nums"] },
});
