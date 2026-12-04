import { SymbolView } from "expo-symbols";
import { I18nManager, StyleSheet } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { actionColors, colors, spacing } from "@/theme";

export function BackButton({ accessibilityLabel, onPress }: { accessibilityLabel: string; onPress: () => void }) {
  const chevron = I18nManager.isRTL ? "chevron_right" : "chevron_left";
  return <ActionButton testID="k2f-back-button" secondary label="Back" accessibilityLabel={accessibilityLabel} onPress={onPress}
    style={styles.button} leadingIcon={<SymbolView accessible={false} importantForAccessibility="no" aria-hidden
      name={{ ios: "chevron.backward", android: chevron, web: chevron }} size={spacing.lg} tintColor={actionColors.secondary.ink} />} />;
}

const styles = StyleSheet.create({
  button: { alignSelf: "flex-start", maxWidth: "100%", flexDirection: "row", gap: spacing.xs,
    paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: colors.controlBorder },
});
