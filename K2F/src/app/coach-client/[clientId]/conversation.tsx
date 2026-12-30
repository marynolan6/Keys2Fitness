import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useCallback } from "react";

import { ThemedBackground } from "@/components/ThemedBackground";
import { MessagingHeader, NewMessagesDivider } from "@/messages/MessageFeatures";
import { MessageTimestamp } from "@/messages/MessageTimestamp";
import { MessageBubble } from "@/messages/MessageBubble";
import { startsMessageGroup } from "@/messages/messageTime";
import { useLocalDay } from "@/hooks/useLocalDay";
import { getThreadMessages, markThreadRead, useMessages } from "@/messages/messageStore";
import { isUnreadFor } from "@/messages/mockMessageCoachClient";
import { MessageComposer } from "@/messages/MessageComposer";
import { VideoMessageCard } from "@/messages/VideoMessageCard";
import { useVideoSubmissions } from "@/videoReviews/videoReviewStore";
import { getClientById } from "@/clients/mockClients";
import { colors, typography } from "@/theme";
import { card } from "@/surfaces";
import { MessageThread } from "@/messages/MessageThread";

export default function CoachConversation() {
  const { clientId, from } = useLocalSearchParams<{
    clientId: string;
    from?: string;
  }>();

  return <Conversation key={clientId} clientId={clientId} from={from} />;
}

function Conversation({
  clientId,
  from,
}: {
  clientId: string;
  from?: string;
}) {
  const router = useRouter();

  const backLabel =
    from === "profile"
      ? "Back to client profile"
      : from === "dashboard"
        ? "Back to coach home"
        : "Back to Messages";

  const messages = useMessages();
  const videos = useVideoSubmissions();

  // Find the selected client using their unique ID.
  const selectedClient = getClientById(clientId);

  // Mark the conversation as read when the coach opens it.
  useFocusEffect(
    useCallback(() => {
      if (selectedClient) {
        markThreadRead(clientId, "coach");
      }
    }, [clientId, selectedClient])
  );

  const today = useLocalDay();

  const orderedMessages = selectedClient
    ? getThreadMessages(messages, clientId)
    : [];

  return (
    <ThemedBackground>
      <MessageThread
        header={
          <MessagingHeader
            title={selectedClient?.name ?? "Client unavailable"}
            avatar={!!selectedClient}
            avatarId={selectedClient?.id}
            subtitle={selectedClient?.goal}
            backLabel={backLabel}
            onBack={() =>
              router.canGoBack()
                ? router.back()
                : router.replace(
                    from === "profile"
                      ? {
                          pathname: "/coach-client/[clientId]",
                          params: { clientId },
                        }
                      : from === "dashboard"
                        ? "/coach"
                        : "/coach/messages"
                  )
            }
          />
        }
        composer={
          selectedClient && (
            <MessageComposer client={selectedClient} role="coach" />
          )
        }
      >
        {/* Display an empty state for new conversations. */}
        {selectedClient && orderedMessages.length === 0 && (
          <View style={styles.emptyConversation}>
            <Text style={styles.emptyConversationText}>
              No messages with {selectedClient.name} yet.
            </Text>
          </View>
        )}

        {orderedMessages.map((item, index) => {
          const previousMessage = orderedMessages[index - 1];

          const showTimestamp = startsMessageGroup(
            item.createdAt,
            previousMessage?.createdAt
          );

          const showNewMessages =
            isUnreadFor(item, "coach") &&
            (!previousMessage || !isUnreadFor(previousMessage, "coach"));

          const isOwnMessage = item.senderType === "coach";

          return (
            <View key={item.id}>
              {showNewMessages && <NewMessagesDivider />}

              {showTimestamp && (
                <MessageTimestamp
                  createdAt={item.createdAt}
                  today={today}
                />
              )}

              {item.attachment ? (
                // Preserve the existing workout video review workflow.
                <VideoMessageCard
                  message={item}
                  submissions={videos}
                  onReview={(videoId) =>
                    router.push({
                      pathname: "/coach-videos/[videoId]",
                      params: { videoId, clientId },
                    })
                  }
                />
              ) : (
                // Share the same modern animated bubble as the client.
                <MessageBubble
                  message={item.message}
                  sender={isOwnMessage ? "You" : item.sender}
                  isOwnMessage={isOwnMessage}
                  time={new Date(item.createdAt).toLocaleTimeString(
                    "en-US",
                    {
                      hour: "numeric",
                      minute: "2-digit",
                    }
                  )}
                />
              )}
            </View>
          );
        })}
      </MessageThread>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  emptyConversation: {
    ...card,
    alignItems: "center",
  },
  emptyConversationText: {
    color: colors.textMuted,
    fontSize: typography.body,
    textAlign: "center",
  },
});