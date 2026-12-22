import { createContext, useContext, useState, type PropsWithChildren } from "react";
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { FillPulse } from "@/components/ConfirmationPulse";
import { PulsePressable } from "@/components/PulsePressable";
import { actionColors, colors, layout, radii, spacing, textStyles } from "@/theme";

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
  const rectangular = inline || (inRow && (row.paired ?? width < row.width - 1));
  const status = success ? "Saved" : saving ? "Saving…" : undefined;
  const inactive = disabled || !!status;
  const compact = selected !== undefined;
  const tone = success ? actionColors.success
    : inactive ? actionColors.disabled : danger ? actionColors.danger
      : secondary || compact ? actionColors.secondary : actionColors.primary;
  return <PulsePressable testID={testID} pressColor={tone.pressed} accessibilityLabel={status ?? accessibilityLabel}
    onLayout={inRow && row.paired === undefined ? event => setWidth(event.nativeEvent.layout.width) : undefined}
    accessibilityHint={accessibilityHint} aria-live={success ? "polite" : undefined}
    accessibilityState={{ disabled: inactive, selected, expanded }} aria-pressed={selected} aria-expanded={expanded} disabled={inactive} onPress={onPress}
    onFocus={() => setFocused(Platform.OS !== "web")} onBlur={() => setFocused(false)}
    style={[styles.target, inRow && styles.grow, inline && styles.inline, rectangular && styles.rectangle,
      compact && styles.compact, compact && { backgroundColor: tone.fill },
      selected && styles.selected, focused && !inactive && styles.focus, style]}>
    {compact ? <Text style={[styles.label, { color: tone.ink }]}>{status ?? label}</Text> :
      tint => <ActionFace label={label} status={status} tone={tone}
        style={[(inRow || inline) && styles.flush, rectangular && styles.rectangle, inline && styles.inlineFace]}>{tint}</ActionFace>}
  </PulsePressable>;
}

// A card that is itself a button can display the same action without nesting another press target.
export function ActionFace({ label, status, tone = actionColors.primary, style, children }: PropsWithChildren<{
  label: string; status?: string; tone?: (typeof actionColors)[keyof typeof actionColors]; style?: StyleProp<ViewStyle>;
}>) {
  return <View pointerEvents="none" style={[styles.face, style, { backgroundColor: tone.fill }]}>
    {children}
    {/* The original label keeps both buttons sized and wrapped the same way during a save. */}
    <Text aria-hidden={!!status} style={[styles.label, { color: tone.ink }, status && styles.hidden]}>{label}</Text>
    {tone === actionColors.success && <FillPulse />}
    {status && <Text style={[styles.label, styles.status, { color: tone.ink }]}>{status}</Text>}
  </View>;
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
  compact: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: "center", borderRadius: radii.button },
  selected: { borderColor: colors.primaryDeep, borderWidth: 1 },
  focus: { outlineColor: colors.text, outlineWidth: 2, outlineOffset: 2, outlineStyle: "solid" },
  label: { ...textStyles.label, textAlign: "center", flexShrink: 1, maxWidth: "100%" },
});
