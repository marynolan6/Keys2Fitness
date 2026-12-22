import { SymbolView } from "expo-symbols";
import type { PropsWithChildren } from "react";
import { I18nManager, StyleSheet, Text, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

export function BackButton({ accessibilityLabel, onPress }: { accessibilityLabel: string; onPress: () => void }) {
  const chevron = I18nManager.isRTL ? "chevron_right" : "chevron_left";
  return <PulsePressable testID="k2f-back-button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={styles.button}>
    <SymbolView accessible={false} importantForAccessibility="no" aria-hidden
      name={{ ios: "chevron.backward", android: chevron, web: chevron }} size={spacing.xl} tintColor={colors.primaryDeep} />
  </PulsePressable>;
}

export function SheetHeading({ children, backLabel, onBack }: PropsWithChildren<{ backLabel: string; onBack: () => void }>) {
  return <View style={styles.row}>
    <BackButton accessibilityLabel={backLabel} onPress={onBack} />
    <Text accessibilityRole="header" style={styles.heading}>{children}</Text>
  </View>;
}

const styles = StyleSheet.create({
  button: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget,
    borderRadius: radii.pill, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heading: { ...textStyles.section, flex: 1 },
});
