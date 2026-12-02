import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useCallback, useRef } from "react";

import { ThemedBackground } from "@/components/ThemedBackground";
import { BackButton } from "@/components/BackButton";
import { getThreadMessages, markThreadRead, useMessages } from "@/messages/messageStore";
import { isUnreadFor } from "@/messages/mockMessageCoachClient";
import { MessageComposer } from "@/messages/MessageComposer";
import { VideoMessageCard } from "@/messages/VideoMessageCard";
import { useVideoSubmissions } from "@/videoReviews/videoReviewStore";
// K2F-282: Find the selected client's profile using their ID.
// This allows clients without messages to display their correct name.
import { getClientById } from "@/clients/mockClients";
import { actionColors, colors, layout, radii, spacing, textStyles, typography } from "@/theme";

import { ClientAvatar } from "@/components/ClientAvatar";
import { PageTitle } from "@/components/K2FBrand";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function CoachConversation() {
  const { clientId, from } = useLocalSearchParams<{ clientId: string; from?: string }>();
  return <Conversation key={clientId} clientId={clientId} from={from} />;
}

function Conversation({ clientId, from }: { clientId: string; from?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const backLabel = from === "profile" ? "Back to client profile" : from === "dashboard" ? "Back to coach home" : "Back to Messages";
  const messages = useMessages();
  const videos = useVideoSubmissions();
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const lastScrolledId = useRef<string | undefined>(undefined);

  // K2F-282: Retrieve the client selected from the Messages list.
  // Each client has a unique ID, so profiles won't get mixed up.
  const selectedClient = getClientById(clientId);
  useFocusEffect(useCallback(() => { if (selectedClient) markThreadRead(clientId, "coach"); }, [clientId, selectedClient]));

  const oneHour = 30 * 60 * 1000;

  const orderedMessages = selectedClient ? getThreadMessages(messages, clientId) : [];

  return (
    <ThemedBackground>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top}
      >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: spacing.md }]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          const id = orderedMessages.at(-1)?.id;
          if (id !== lastScrolledId.current) { lastScrolledId.current = id; scrollViewRef.current?.scrollToEnd({ animated: true }); }
        }}
      >
        <BackButton accessibilityLabel={backLabel}
          onPress={() => router.canGoBack() ? router.back() : router.replace(from === "profile" ? {
            pathname: "/coach-client/[clientId]", params: { clientId },
          } : from === "dashboard" ? "/coach" : "/coach/messages")} />


        {/* K2F-282: Show the selected client's name and profile.
            Use mockClients instead of relying on existing messages.
            This also supports clients without message history.
        */}
        <View style={styles.profileHeader}>
          <ClientAvatar name={selectedClient?.name ?? "Client"} />

          <View style={styles.profileText}>
            {/* Display the selected client's name. */}
            <PageTitle style={styles.title}>{selectedClient?.name ?? "Client unavailable"}</PageTitle>

            {/* Display their fitness goal when available. */}
            {selectedClient?.goal ? (
              <Text style={styles.clientGoal}>
                {selectedClient.goal}
              </Text>
            ) : null}
          </View>
        </View>

        {/* K2F-282: Display a message when the client has no
            conversation history yet.
        */}
        {selectedClient && orderedMessages.length === 0 && (
          <View style={styles.emptyConversation}>
            <Text style={styles.emptyConversationText}>
              No messages with {selectedClient.name} yet.
            </Text>
          </View>
        )}

        {orderedMessages.map((item, index) => {
          const previousMessage = orderedMessages[index - 1];

          const showTimestamp =
            !previousMessage ||
            new Date(item.createdAt).getTime() -
            new Date(previousMessage.createdAt).getTime() >
            oneHour;

          const showNewMessages =
            isUnreadFor(item, "coach") && (!previousMessage || !isUnreadFor(previousMessage, "coach"));

          return (
            <View key={item.id}>
              {showNewMessages && (
                <View style={styles.newMessagesRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.newMessagesText}>
                    New messages
                  </Text>
                  <View style={styles.dividerLine} />
                </View>
              )}

              {showTimestamp && (
                <Text style={styles.timestamp}>{new Date(item.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</Text>
              )}

              {item.attachment ? <VideoMessageCard message={item} submissions={videos}
                onReview={(videoId) => router.push({ pathname: "/coach-videos/[videoId]", params: { videoId, clientId } })} /> : <View
                style={[
                  styles.messageBubble,
                  item.senderType === "coach" && styles.coachBubble,
                ]}
              >
                <Text
                  style={[
                    styles.message,
                    item.senderType === "coach" && styles.coachMessage,
                  ]}
                >
                  {item.message}
                </Text>
              </View>}
            </View>
          );
        })}
      </ScrollView>
      {selectedClient && <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        <MessageComposer client={selectedClient} role="coach" />
      </View>}
      </KeyboardAvoidingView>
    </ThemedBackground>
  );
}


const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center",
    padding: spacing.lg,
  },
  composer: {
    width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.sm,
  },

  timestamp: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
    textAlign: "center",
  },
  messageBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderRadius: radii.button,
    marginBottom: spacing.md,
    maxWidth: "85%",
    padding: spacing.md,
  },
  coachBubble: {
    alignSelf: "flex-end",
    backgroundColor: actionColors.primary.fill,
  },
  message: {
    color: colors.text,
    fontSize: typography.body,
  },
  coachMessage: {
    color: actionColors.primary.ink,
  },
  newMessagesRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  dividerLine: {
    backgroundColor: colors.textMuted,
    flex: 1,
    height: 1,
  },
  newMessagesText: {
    color: colors.textMuted,
    fontSize: typography.label,
    fontWeight: "700",
  },
  profileHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  title: {
    ...textStyles.page,
    flex: 1,
  },
  
  // K2F-97: Allows the client name and goal to fit on mobile.
  profileText: {
    flex: 1,
  },

  // Shows the selected client's fitness goal.
  clientGoal: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },

  // Container displayed when there are no messages.
  emptyConversation: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.lg,
    alignItems: "center",
  },

  // Explains that this client has no messages yet.
  emptyConversationText: {
    color: colors.textMuted,
    fontSize: typography.body,
    textAlign: "center",
  },


});
