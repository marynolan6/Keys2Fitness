import { StyleSheet, Text, View } from "react-native";
import { ActionButton } from "@/components/ActionButton";

import type { MessageSearchResult } from "@/messages/messageSearch";
import { VideoMessageCard } from "./VideoMessageCard";
import type { VideoSubmission } from "@/videoReviews/videoReview";
import { card, featuredCard } from "@/surfaces";
import { colors, spacing, textStyles, typography } from "@/theme";

type MessageSearchResultsProps = {
  query: string;
  results: MessageSearchResult[];
  videos: readonly VideoSubmission[];
  // Clears the query so the full conversation shows again.
  onClearQuery: () => void;
};

// e.g. "Tue, Nov 3 · 12:10 PM": a full date so results from different days are easy to tell apart.
function formatResultTime(createdAt: string): string {
  const date = new Date(createdAt);
  const day = date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

export function MessageSearchResults({ query, results, videos, onClearQuery }: MessageSearchResultsProps) {
  const trimmed = query.trim();

  if (results.length === 0) {
    return (
      <View style={styles.empty} accessibilityLiveRegion="polite">
        <Text style={styles.emptyTitle} accessibilityRole="header">No matching messages</Text>
        <Text style={styles.emptyBody}>
          Nothing in your conversation with your coach mentions “{trimmed}”. Check the spelling or try a shorter word.
        </Text>
        <ActionButton inline secondary label="Clear search" onPress={onClearQuery} style={styles.clearButton} />
      </View>
    );
  }

  return (
    <View>
      <Text accessibilityLiveRegion="polite" style={styles.count}>
        {results.length} {results.length === 1 ? "message" : "messages"} matching “{trimmed}”
      </Text>

      {results.map(({ message, segments }) => {
        if (message.attachment) return <VideoMessageCard key={message.id} message={message} submissions={videos} />;
        const sender = message.senderType === "client" ? "You" : message.sender;
        const time = formatResultTime(message.createdAt);
        return (
          <View
            key={message.id}
            style={[styles.result, message.senderType === "client" && styles.ownResult]}
            accessible
            accessibilityLabel={`${sender}, ${time}: ${message.message}`}
          >
            <View style={styles.meta}>
              <Text style={styles.sender}>{sender}</Text>
              <Text style={styles.time}>{time}</Text>
            </View>
            <Text style={styles.text}>
              {segments.map((segment, index) =>
                segment.isMatch ? (
                  <Text key={index} style={styles.highlight}>
                    {segment.text}
                  </Text>
                ) : (
                  segment.text
                ),
              )}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  count: {
    color: colors.textMuted,
    fontSize: typography.label,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  result: { ...featuredCard, marginBottom: spacing.md },
  ownResult: {
    borderLeftColor: colors.primary,
  },
  meta: {
    alignItems: "baseline",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  sender: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "700",
  },
  time: textStyles.meta,
  text: { ...textStyles.body, marginTop: spacing.xs },
  highlight: {
    backgroundColor: colors.surfaceMuted,
    color: colors.primaryDark,
    fontWeight: "700",
  },
  empty: card,
  emptyTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "700",
  },
  emptyBody: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.xs,
  },
  clearButton: { alignSelf: "flex-start", marginTop: spacing.md },
});
