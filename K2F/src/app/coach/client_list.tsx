// defines the client list screen for the coach, allowing them to view and select clients.
// K2F-151: client list screen
// K2F-152: selectable client cards
// K2F-153: open the selected client's profile
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { searchClientsByName } from "@/clients/mockClients";
import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { ActionButton } from "@/components/ActionButton";
import { ConversationSearchBar } from "@/messages/ConversationSearchBar";
import { useVideoReviewQueue } from "@/videoReviews/videoReviewStore";
import { ClientAvatar } from "@/components/ClientAvatar";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";

export default function Client_List() {
  const insets = useSafeAreaInsets();
  const { clients, loadStatus } = useCoachClientsState();
  const [query, setQuery] = useState("");
  const matches = searchClientsByName(clients, query);
  const { pending: pendingVideos } = useVideoReviewQueue();

  return (
    <ThemedBackground>
      <TabScrollView keyboardShouldPersistTaps="handled"
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      >
        <K2FBrand coach />
        <PageTitle>My Clients</PageTitle>

        {loadStatus !== "ready" ? <View style={styles.emptyCard}>
          {loadStatus === "loading" ? <Text style={textStyles.meta}>Loading clients…</Text> : <>
            <Text accessibilityRole="alert" style={textStyles.body}>The client list could not be loaded.</Text>
            <ActionButton label="Retry client list" secondary onPress={reloadCoachClients} />
          </>}
        </View> : <>
        {!!clients.length && <ConversationSearchBar query={query} onChangeQuery={setQuery} autoFocus={false}
          placeholder="Search clients by name" accessibilityLabel="Search clients by name" />}
        <View style={styles.metaRow}>
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {matches.length} {matches.length === 1 ? "client" : "clients"}
          </Text>
          <Text style={styles.demoLabel}>Demo data</Text>
        </View>

        {matches.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{clients.length ? "No matching clients" : "No clients yet"}</Text>
            <Text style={styles.emptyText}>
              {clients.length ? "Try another name or clear the search." : "Clients assigned to you will appear here."}
            </Text>
          </View>
        ) : (
          <View style={styles.roster}>{matches.map((client) => {
            const waiting = pendingVideos.filter(
              (video) => video.clientId === client.id,
            ).length;
            const status = waiting ? `${waiting} ${waiting === 1 ? "video" : "videos"} awaiting review` : "No videos waiting";
            return (
              <Pressable
                key={client.id}
                accessibilityRole="button"
                accessibilityLabel={`${client.name}, ${client.goal}. ${status}. Open client profile`}
                onPress={() =>
                  router.push({
                    pathname: "/coach-client/[clientId]",
                    params: { clientId: client.id },
                  })
                }
                style={({ pressed }) => [
                  styles.clientCard,
                  pressed && styles.clientCardPressed,
                ]}
              >
                <ClientAvatar name={client.name} />

                <View style={styles.clientInfo}>
                  <Text style={styles.clientName}>{client.name}</Text>
                  <Text style={styles.clientGoal}>{client.goal}</Text>
                  <Text style={waiting ? styles.statusText : styles.clientGoal}>{status}</Text>
                </View>
                <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} size={spacing.lg} tintColor={colors.primaryDark} />
              </Pressable>
            );
          })}</View>
        )}</>}
      </TabScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  content: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },


  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  count: {
    color: colors.textMuted,
    fontSize: typography.body,
  },

  demoLabel: {
    color: colors.primaryDark,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.control,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: typography.label,
    fontWeight: "700",
    overflow: "hidden",
  },

  roster: { borderRadius: radii.card, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },

  // K2F-152: feedback when a card is pressed
  clientCardPressed: {
    opacity: 0.7,
    backgroundColor: colors.surfaceMuted,
  },

  // Lets long names wrap
  clientInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  clientName: textStyles.label,

  clientGoal: {
    color: colors.textMuted,
    fontSize: typography.label,
  },


  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: "center",
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "700",
  },

  emptyText: {
    color: colors.textMuted,
    fontSize: typography.label,
    textAlign: "center",
  },
  statusText: {
    color: colors.primaryDark,
    fontSize: typography.label,
    fontWeight: "700",
  },
});
