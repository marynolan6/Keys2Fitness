import { SymbolView } from "expo-symbols";
import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

export function DayNavigator({ label, onPrevious, onNext, children }: PropsWithChildren<{
  label: string; onPrevious?: () => void; onNext?: () => void;
}>) {
  return <View style={styles.row}>
    <DayArrow previous onPress={onPrevious} />
    <View style={styles.center}>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.date}>{label}</Text>
      {children}
    </View>
    <DayArrow onPress={onNext} />
  </View>;
}

function DayArrow({ previous = false, onPress }: { previous?: boolean; onPress?: () => void }) {
  const name = previous ? "arrow_back" : "arrow_forward";
  return <Pressable accessibilityRole="button" accessibilityLabel={previous ? "Previous day" : "Next day"}
    accessibilityState={{ disabled: !onPress }} disabled={!onPress} onPress={onPress}
    style={({ pressed }) => [styles.arrow, !onPress && styles.disabled, pressed && styles.pressed]}>
    <SymbolView name={{ ios: previous ? "arrow.left" : "arrow.right", android: name, web: name }} size={spacing.xl}
      tintColor={onPress ? colors.primaryDeep : colors.textMuted} accessible={false} aria-hidden />
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, backgroundColor: colors.surface, borderRadius: radii.card },
  center: { flex: 1, minWidth: 0, alignItems: "center", gap: spacing.xs }, date: { ...textStyles.label, textAlign: "center" },
  arrow: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, alignItems: "center", justifyContent: "center", padding: spacing.sm,
    borderWidth: 1, borderColor: colors.primaryDark, backgroundColor: colors.surface, borderRadius: radii.control },
  disabled: { backgroundColor: colors.surfaceMuted, borderColor: colors.border }, pressed: { backgroundColor: colors.surfaceMuted },
});
