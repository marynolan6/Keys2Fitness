import { createContext, useContext, useState, type PropsWithChildren, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { ConfirmationPulse } from "@/components/ConfirmationPulse";
import { actionColors, colors, layout, radii, spacing, textStyles } from "@/theme";

type Props = {
  label: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean;
  leadingIcon?: ReactNode; testID?: string; success?: boolean; accessibilityHint?: string; inline?: boolean;
  secondary?: boolean; danger?: boolean; selected?: boolean; expanded?: boolean; style?: StyleProp<ViewStyle>;
};

const RowWidth = createContext<number | null>(null);

// Flex wraps at the labels' natural widths. A button alone on a line fills the row and stays oval.
export function ActionRow({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const [width, setWidth] = useState(0);
  return <View style={[styles.row, style]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <RowWidth.Provider value={width}>{children}</RowWidth.Provider>
  </View>;
}

export function ActionButton({ label, onPress, accessibilityLabel = label, accessibilityHint, disabled = false, inline,
  secondary, danger, success = false, selected, expanded, style, leadingIcon, testID }: Props) {
  const [focused, setFocused] = useState(false);
  const rowWidth = useContext(RowWidth);
  const [width, setWidth] = useState(0);
  const inRow = rowWidth !== null;
  const rectangular = inline || (inRow && width < rowWidth - 1);
  const inactive = disabled || success;
  const tone = success ? actionColors.success : disabled ? actionColors.disabled : danger ? actionColors.danger
    : secondary || selected !== undefined ? actionColors.secondary : actionColors.primary;
  // Selection controls and the compact Back button keep their full-size outline.
  const compact = selected !== undefined || !!leadingIcon;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
    onLayout={inRow ? event => setWidth(event.nativeEvent.layout.width) : undefined}
    accessibilityHint={accessibilityHint} aria-live={success ? "polite" : undefined}
    accessibilityState={{ disabled: inactive, selected, expanded }} aria-pressed={selected} aria-expanded={expanded} disabled={inactive} onPress={onPress}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.target, inRow && styles.grow, inline && styles.inline, rectangular && styles.rectangle,
      compact && styles.compact, compact && { backgroundColor: pressed ? tone.pressed : tone.fill },
      selected && styles.selected, focused && !inactive && styles.focus, style]}>
    {({ pressed }) => {
      if (compact) return <>{leadingIcon}<Text style={[styles.label, { color: tone.ink }]}>{label}</Text></>;
      const face = <ActionFace label={success ? `✓  ${label}` : label} tone={tone} pressed={pressed}
        style={[(inRow || inline) && styles.flush, rectangular && styles.rectangle, inline && styles.inlineFace]} />;
      return success ? <ConfirmationPulse>{face}</ConfirmationPulse> : face;
    }}
  </Pressable>;
}

// A card that is itself a button can display the same action without nesting another press target.
export function ActionFace({ label, tone = actionColors.primary, pressed, style }: {
  label: string; tone?: (typeof actionColors)[keyof typeof actionColors]; pressed?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return <View pointerEvents="none" style={[styles.face, style, { backgroundColor: pressed ? tone.pressed : tone.fill }]}>
    <Text style={[styles.label, { color: tone.ink }]}>{label}</Text>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginHorizontal: spacing.sm },
  grow: { flexGrow: 1 },
  rectangle: { borderRadius: radii.button },
  inline: { minWidth: layout.minTouchTarget + spacing.lg },
  inlineFace: { paddingHorizontal: spacing.md },
  flush: { marginHorizontal: 0 },
  target: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, maxWidth: "100%", justifyContent: "center", borderRadius: radii.pill },
  face: { minHeight: layout.minTouchTarget - 2 * spacing.xs, marginVertical: spacing.xs, marginHorizontal: spacing.sm,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  compact: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: "center", borderRadius: radii.button },
  selected: { borderColor: colors.primaryDeep, borderWidth: 1 },
  focus: { outlineColor: colors.text, outlineWidth: 2, outlineOffset: 2, outlineStyle: "solid" },
  label: { ...textStyles.label, textAlign: "center", flexShrink: 1, maxWidth: "100%" },
});
