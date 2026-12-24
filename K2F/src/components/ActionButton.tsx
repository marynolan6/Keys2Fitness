import { createContext, useContext, useState, type PropsWithChildren } from "react";
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { FillPulse } from "@/components/ConfirmationPulse";
import { useReducedMotion } from "@/components/Motion";
import { PulsePressable } from "@/components/PulsePressable";
import { actionColors, buttonLabel, colors, layout, motion, radii, spacing, textStyles } from "@/theme";

type Props = {
  label: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean;
  testID?: string; saving?: boolean; success?: boolean; accessibilityHint?: string; inline?: boolean;
  secondary?: boolean; danger?: boolean; selected?: boolean; expanded?: boolean; style?: StyleProp<ViewStyle>;
};

const RowLayout = createContext<{ width: number; paired?: boolean } | null>(null);

// A known pair can switch shapes immediately, before the new widths arrive from onLayout.
export function ActionRow({ children, style, paired }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; paired?: boolean }>) {
  const [width, setWidth] = useState(0);
  return <View style={[styles.row, style]} onLayout={paired === undefined ? event => setWidth(event.nativeEvent.layout.width) : undefined}>
    <RowLayout.Provider value={{ width, paired }}>{children}</RowLayout.Provider>
  </View>;
}

export function ActionButton({ label, onPress, accessibilityLabel = label, accessibilityHint, disabled = false, inline,
  secondary, danger, saving, success, selected, expanded, style, testID }: Props) {
  const [focused, setFocused] = useState(false);
  const row = useContext(RowLayout);
  const [width, setWidth] = useState(0);
  const inRow = row !== null;
  const compact = selected !== undefined;
  const rectangular = inline || compact || (inRow && (row.paired ?? width < row.width - 1));
  const status = success ? "Saved" : saving ? "Saving…" : undefined;
  const inactive = disabled || !!status;
  const tone = success ? actionColors.success
    : inactive ? actionColors.disabled : danger ? actionColors.danger
      : secondary || compact ? actionColors.secondary : actionColors.primary;
  return <PulsePressable testID={testID} pressColor={tone.pressed} accessibilityLabel={status ?? accessibilityLabel}
    onLayout={inRow && row.paired === undefined ? event => setWidth(event.nativeEvent.layout.width) : undefined}
    accessibilityHint={accessibilityHint} aria-live={success ? "polite" : undefined}
    accessibilityState={{ disabled: inactive, selected, expanded }} aria-pressed={selected} aria-expanded={expanded} disabled={inactive} onPress={onPress}
    onFocus={() => setFocused(Platform.OS !== "web")} onBlur={() => setFocused(false)}
    style={[styles.target, inRow && styles.grow, inline && styles.inline, rectangular && styles.rectangle,
      focused && !inactive && styles.focus, style]}>
    {(tint, pressed) => <ActionFace label={label} status={status} tone={tone} pressed={pressed}
      style={[(inRow || inline || compact) && styles.flush, rectangular && styles.rectangle, inline && styles.inlineFace,
        compact && styles.compact, selected && styles.selected]}>{tint}</ActionFace>}
  </PulsePressable>;
}

// A card that is itself a button can display the same action without nesting another press target.
export function ActionFace({ label, status, tone = actionColors.primary, style, children, pressed }: PropsWithChildren<{
  label: string; pressed: boolean; status?: string; tone?: (typeof actionColors)[keyof typeof actionColors]; style?: StyleProp<ViewStyle>;
}>) {
  const reduced = useReducedMotion();
  return <Animated.View pointerEvents="none" style={[styles.face, style, { backgroundColor: tone.fill }, !reduced && {
    transform: [{ scale: pressed ? motion.pressScale : 1 }], transitionProperty: "transform",
    transitionDuration: pressed ? motion.pressIn : motion.release, transitionTimingFunction: "ease-out",
  }]}>
    {children}
    {/* Reserve the original label's space while the save status is visible. */}
    <Text {...buttonLabel} aria-hidden={!!status} style={[styles.label, { color: tone.ink }, status && styles.hidden]}>{label}</Text>
    {tone === actionColors.success && <FillPulse />}
    {status && <Text {...buttonLabel} style={[styles.label, styles.status, { color: tone.ink }]}>{status}</Text>}
  </Animated.View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginHorizontal: spacing.sm },
  grow: { flexGrow: 1 },
  rectangle: { borderRadius: radii.button },
  inline: { minWidth: layout.minTouchTarget + spacing.lg },
  inlineFace: { paddingHorizontal: spacing.md },
  flush: { marginHorizontal: 0 },
  hidden: { opacity: 0 },
  status: { position: "absolute" },
  target: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, maxWidth: "100%", justifyContent: "center", borderRadius: radii.pill },
  face: { overflow: "hidden", minHeight: layout.minTouchTarget - 2 * spacing.xs, marginVertical: spacing.xs, marginHorizontal: spacing.sm,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  compact: { minHeight: layout.minTouchTarget, marginVertical: 0, flexGrow: 1 },
  selected: { borderColor: colors.primaryDeep, borderWidth: 1 },
  focus: { outlineColor: colors.text, outlineWidth: 2, outlineOffset: 2, outlineStyle: "solid" },
  label: { ...textStyles.label, textAlign: "center", flexShrink: 1, maxWidth: "100%" },
});
