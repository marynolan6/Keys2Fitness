import { StyleSheet, Text } from "react-native";

import { colors, radii, spacing, textStyles } from "@/theme";
import { formatMessageTimestamp } from "./messageTime";

export function MessageTimestamp({ createdAt, today }: { createdAt: string; today: string }) {
  return <Text style={styles.timestamp}>{formatMessageTimestamp(createdAt, today)}</Text>;
}

const styles = StyleSheet.create({
  timestamp: {
    ...textStyles.meta,
    color: colors.textMuted,
    alignSelf: "center",
    maxWidth: "100%",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.button,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
    textAlign: "center",
  },
});
