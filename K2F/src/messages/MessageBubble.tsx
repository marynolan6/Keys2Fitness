import { StyleSheet, Text, View } from "react-native";

import { PopCard } from "@/components/Motion";
import { actionColors, colors, radii, spacing, textStyles } from "@/theme";

type MessageBubbleProps = {
  message: string;
  sender: string;
  time?: string;
  isOwnMessage: boolean;
};

export function MessageBubble({
  message,
  sender,
  time,
  isOwnMessage,
}: MessageBubbleProps) {
  // Shared entrance animation also supports system Reduce Motion.
  return (
    <PopCard>{() => (
      <View style={[styles.bubble, isOwnMessage ? styles.ownBubble : styles.otherBubble]}>
        <Text style={[styles.sender, isOwnMessage ? styles.ownText : styles.otherSender]}>
          {sender}
        </Text>
        <Text style={[styles.message, isOwnMessage ? styles.ownText : styles.otherText]}>
          {message}
        </Text>
        {time && (
          <Text style={[styles.time, isOwnMessage ? styles.ownText : styles.otherTime]}>
            {time}
          </Text>
        )}
      </View>
    )}</PopCard>
  );
}

const styles = StyleSheet.create({
  bubble: {
    borderRadius: radii.card,
    borderWidth: 1,
    gap: spacing.xs,
    marginBottom: spacing.md,
    maxWidth: "90%",
    padding: spacing.md,
  },
  ownBubble: {
    alignSelf: "flex-end",
    backgroundColor: actionColors.primary.fill,
    borderColor: actionColors.primary.fill,
    borderBottomRightRadius: radii.control,
  },
  otherBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderBottomLeftRadius: radii.control,
  },
  sender: textStyles.label,
  message: textStyles.body,
  time: {
    ...textStyles.meta, alignSelf: "flex-end", textAlign: "right",
  },
  ownText: {
    color: actionColors.primary.ink,
  },
  otherText: { color: colors.text },
  otherSender: { color: colors.primaryDeep },
  otherTime: { color: colors.textMuted },
});
