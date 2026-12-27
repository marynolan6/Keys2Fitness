import { SymbolView } from "expo-symbols";
import { Animated, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { useGuardedNavigation } from "@/forms/UnsavedChanges";
import { selectedActions } from "@/profile/quickActions";
import { useQuickActions } from "@/profile/QuickActionPreferences";
import { launchQuickAction } from "@/profile/launchQuickAction";
import { buttonLabel, colors, isCompactLayout, layout, navigation, radii, spacing, textStyles } from "@/theme";

export function AppQuickAccessMenu({ progress, distance, onMeasure, dismiss }: {
  progress: Animated.Value;
  distance: number;
  onMeasure: (height: number) => void;
  dismiss: (next?: () => void) => void;
}) {
  const leave = useGuardedNavigation();
  const { role, selected } = useQuickActions();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const items = selectedActions(role, selected);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  // Include the gap in the slide distance so the panel rises from the bar's edge.
  return (
    <View pointerEvents="box-none" style={styles.clip} onLayout={e => onMeasure(e.nativeEvent.layout.height)}>
      <Animated.View testID="k2f-quick-menu" style={[styles.panel, compact && styles.compactPanel,
        { opacity: distance ? 1 : 0, transform: [{ translateY }] }]}>
        <ScrollView style={styles.list} contentContainerStyle={styles.content}>
          {items.map(({ id, icon, label }) => (
            <PulsePressable key={id} style={[styles.row, compact && styles.compactRow]} accessibilityLabel={label}
              onPress={() => dismiss(() => leave(() => launchQuickAction(id)))}>
              <SymbolView name={icon} size={spacing.lg} tintColor={colors.primaryDark} accessible={false} aria-hidden />
              <Text {...buttonLabel} style={styles.rowLabel}>{label}</Text>
            </PulsePressable>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { alignSelf: "stretch", marginHorizontal: navigation.barMinHeight / 2, paddingBottom: spacing.sm,
    flexShrink: 1, minHeight: 0, overflow: "hidden" },
  panel: { alignSelf: "center", width: "100%", maxWidth: navigation.menuMaxWidth, flexShrink: 1, minHeight: 0,
    backgroundColor: colors.surface, padding: spacing.md, borderRadius: radii.card,
    borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  compactPanel: { padding: spacing.sm },
  list: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { padding: spacing.xs, gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm,
    minHeight: layout.minTouchTarget, padding: spacing.sm, borderRadius: radii.button },
  compactRow: { paddingHorizontal: 0 },
  rowLabel: { ...textStyles.label, flexShrink: 1 },
});
