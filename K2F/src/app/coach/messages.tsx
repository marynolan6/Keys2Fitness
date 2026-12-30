import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, type TextInputInstance, View } from "react-native";

import { demoClients, searchClientsByName } from "@/clients/mockClients";
import { PopCard } from "@/components/Motion";
import { ClientAvatar } from "@/components/ClientAvatar";
import { PulsePressable } from "@/components/PulsePressable";
import { TabScrollView } from "@/components/TabScrollView";
import { ThemedBackground } from "@/components/ThemedBackground";
import { useLocalDay } from "@/hooks/useLocalDay";
import { useQuickAction } from "@/hooks/useQuickAction";
import { ConversationSearchBar } from "@/messages/ConversationSearchBar";
import { MessagingHeader } from "@/messages/MessageFeatures";
import { coachInboxSummaries, useMessages } from "@/messages/messageStore";
import { formatMessageTimestamp } from "@/messages/messageTime";
import { card, featuredCard } from "@/surfaces";
import { actionColors, colors, layout, pageContent, radii, spacing, textStyles, typography } from "@/theme";

export default function CoachMessages() {
  const router = useRouter();
  const today = useLocalDay();
  const messages = useMessages();
  const inbox = useMemo(() => coachInboxSummaries(messages), [messages]);
  const [query, setQuery] = useState("");
  const search = useRef<TextInputInstance>(null);
  useQuickAction(() => search.current?.focus());

  // Start with the roster so a coach can also start a client's first conversation.
  const clients = searchClientsByName(demoClients, query);
  return <ThemedBackground>
    <MessagingHeader title="Messages" backLabel="Back from coach inbox" onBack={() => router.canGoBack() ? router.back() : router.replace("/coach")}>
      <ConversationSearchBar inputRef={search} query={query} onChangeQuery={setQuery} autoFocus={false}
        placeholder="Search clients by name" accessibilityLabel="Search clients by name" />
    </MessagingHeader>
    <TabScrollView contentContainerStyle={pageContent}>
      {!clients.length && <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={textStyles.label}>{demoClients.length ? "No matching clients" : "No clients yet"}</Text>
        <Text style={textStyles.meta}>{demoClients.length ? "Check the name or clear the search." : "Your clients will appear here."}</Text>
      </View>}
      {clients.map(client => {
        const { latest, unread = 0 } = inbox.get(client.id) ?? {};
        const stamp = latest && formatMessageTimestamp(latest.createdAt, today, true);
        const count = unread ? `${unread} new ${unread === 1 ? "message" : "messages"}` : "";
        const preview = latest?.message ?? "No messages yet";
        // Keep existing card press feedback; PopCard adds only an entrance.
        return <PopCard key={client.id} index={demoClients.findIndex(item => item.id === client.id)}>{() => <PulsePressable card accessibilityLabel={`Open conversation with ${client.name}`}
          accessibilityHint={[client.goal, count, stamp, preview].filter(Boolean).join(". ")} style={unread ? styles.unreadCard : styles.card}
          onPress={() => router.push({ pathname: "/coach-client/[clientId]/conversation", params: { clientId: client.id } })}>
          <View style={styles.header}>
            <ClientAvatar name={client.name} clientId={client.id} />
            <View style={styles.identity}>
              <Text style={styles.name}>{client.name}</Text>
              <Text style={textStyles.meta}>{client.goal}</Text>
            </View>
          </View>
          <Text numberOfLines={2} style={unread ? textStyles.body : styles.read}>{preview}</Text>
          {(!!count || !!stamp) && <View style={styles.meta}>
            {!!count && <Text style={styles.unread}>{count}</Text>}
            {stamp && <Text style={textStyles.meta}>{stamp}</Text>}
          </View>}
        </PulsePressable>}</PopCard>;
      })}
    </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  card: { ...card, gap: spacing.sm, minHeight: layout.minTouchTarget },
  unreadCard: { ...featuredCard, gap: spacing.sm, minHeight: layout.minTouchTarget },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  identity: { flex: 1, minWidth: 0 },
  name: { ...textStyles.label, fontSize: typography.body, fontWeight: "700" },
  read: { ...textStyles.body, color: colors.textMuted },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  unread: { ...textStyles.meta, color: actionColors.primary.ink, fontWeight: "700", backgroundColor: actionColors.primary.fill,
    borderRadius: radii.button, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, overflow: "hidden" },
});
