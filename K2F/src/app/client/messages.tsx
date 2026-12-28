import { useState } from "react";
import { router } from "expo-router";
import { useFirstUnreadIndex } from "@/messages/MessageReadState";
import { StyleSheet, Text, View } from "react-native";
import { MessagingHeader, NewMessagesDivider, TypingIndicator } from "@/messages/MessageFeatures";
import { mockCoachTyping } from "@/messages/mockMessageCoachClient";
import { getThreadMessages, useMessages } from "@/messages/messageStore";
import { VideoMessageCard } from "@/messages/VideoMessageCard";
import { useVideoSubmissions } from "@/videoReviews/videoReviewStore";
import { getClientById } from "@/clients/mockClients";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { ActionButton } from "@/components/ActionButton";
import { MessageBubble } from "@/messages/MessageBubble";
import { ConversationSearchBar } from "@/messages/ConversationSearchBar";
import { searchMessages } from "@/messages/messageSearch";
import { MessageSearchResults } from "@/messages/MessageSearchResults";
import { MessageComposer } from "@/messages/MessageComposer";
import { MessageTimestamp } from "@/messages/MessageTimestamp";
import { startsMessageGroup } from "@/messages/messageTime";
import { useLocalDay } from "@/hooks/useLocalDay";
import { ThemedBackground } from "@/components/ThemedBackground";
import { MessageThread } from "@/messages/MessageThread";
import { colors, layout, spacing, typography } from "@/theme";

const backFromMessages = () => router.canGoBack() ? router.back() : router.replace("/client/home");

export default function Messages() {
  const library = useWorkoutLibraryState();
  const client = getClientById(library.data.previewClientId);
  if (library.status !== "ready" || !client) return <ThemedBackground>
    <MessagingHeader title="Messages" backLabel="Back from messages" onBack={backFromMessages} />
    <View style={styles.status}>
      <Text style={styles.empty}>{library.status === "loading" ? "Loading conversation…" : "Conversation unavailable."}</Text>
      {library.status === "error" && <ActionButton label="Retry conversation" onPress={() => { void workoutLibrary.load(); }} />}
    </View>
  </ThemedBackground>;
  return <ClientThread key={client.id} clientId={client.id} clientName={client.name} />;
}

function ClientThread({ clientId, clientName }: { clientId: string; clientName: string }) {
  const today = useLocalDay();
  const messages = getThreadMessages(useMessages(), clientId);

  const videos = useVideoSubmissions();

  // Search lives in local state and only reads this conversation's messages; it never changes them.
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const isShowingResults = isSearchOpen && searchQuery.trim().length > 0;
  const searchResults = isShowingResults ? searchMessages(messages, searchQuery) : [];

  function closeSearch() {
    setIsSearchOpen(false);
    setSearchQuery("");
  }

  const firstUnreadIndex = useFirstUnreadIndex(messages, clientId);

  return (
    <ThemedBackground>
      <MessageThread search={isShowingResults} header={
      <MessagingHeader
        title="Coach Keys"
        avatar
        avatarId="coach"
        backLabel="Back from messages"
        onBack={backFromMessages}
            onSearchPress={() => (isSearchOpen ? closeSearch() : setIsSearchOpen(true))}
          isSearchActive={isSearchOpen}>
          {isSearchOpen && (
            <ConversationSearchBar
              query={searchQuery}
              onChangeQuery={setSearchQuery}
              onCancel={closeSearch}
            />
          )}
        </MessagingHeader>}
        composer={<MessageComposer role="client" client={{ id: clientId, name: clientName }} onSent={closeSearch} />}>
            {isShowingResults ? <MessageSearchResults query={searchQuery} results={searchResults} videos={videos} onClearQuery={() => setSearchQuery("")} />
              : messages.length === 0 ? <Text style={styles.empty}>No messages yet.</Text> : <>
                {messages.map((item, index) => {
                  const showTimestamp = startsMessageGroup(item.createdAt, messages[index - 1]?.createdAt);
                  const own = item.senderType === "client";
                  return <View key={item.id}>
                    {index === firstUnreadIndex && <NewMessagesDivider />}
                    {showTimestamp && <MessageTimestamp createdAt={item.createdAt} today={today} />}
                    {item.attachment ? <VideoMessageCard message={item} submissions={videos} />
                      : <MessageBubble sender={own ? "You" : item.sender} message={item.message} isOwnMessage={own}
                        time={new Date(item.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} />}
                  </View>;
                })}
                {mockCoachTyping && <TypingIndicator sender="Coach Keys" isOwnMessage={false} />}
              </>}
      </MessageThread>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  empty: { padding: spacing.xl, textAlign: "center", color: colors.textMuted, fontSize: typography.body },
  status: { alignSelf: "center", maxWidth: layout.maxContentWidth, paddingHorizontal: spacing.md },
});
