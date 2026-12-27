import { StyleSheet, Text } from "react-native";

import { colors, spacing, typography } from "@/theme";
import { formatMessageTimestamp } from "./messageTime";

export function MessageTimestamp({ createdAt, today }: { createdAt: string; today: string }) {
  return <Text style={styles.timestamp}>{formatMessageTimestamp(createdAt, today)}</Text>;
}

const styles = StyleSheet.create({
  timestamp: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
    textAlign: "center",
  },
});
