import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { actionColors, colors, layout, radii, spacing, textStyles } from "@/theme";

type Props = {
  label: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean;
  leadingIcon?: ReactNode; testID?: string;
  secondary?: boolean; danger?: boolean; selected?: boolean; showCheckmark?: boolean; expanded?: boolean; style?: StyleProp<ViewStyle>;
};

export function ActionButton({ label, onPress, accessibilityLabel = label, disabled = false, secondary, danger, selected, showCheckmark = true, expanded, style, leadingIcon, testID }: Props) {
  const [focused, setFocused] = useState(false);
  const tone = disabled ? actionColors.disabled : danger ? actionColors.danger
    : secondary || selected !== undefined ? actionColors.secondary : actionColors.primary;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled, selected, expanded }} aria-pressed={selected} aria-expanded={expanded} disabled={disabled} onPress={onPress}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.button, { backgroundColor: pressed ? tone.pressed : tone.fill },
      selected && styles.selected, focused && !disabled && styles.focus, style]}>
    {leadingIcon}
    <Text style={[styles.label, { color: tone.ink }]}>{selected && showCheckmark ? `✓ ${label}` : label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md, alignItems: "center", justifyContent: "center", borderRadius: radii.button },
  selected: { borderColor: colors.primaryDeep, borderWidth: 1 },
  focus: { outlineColor: colors.text, outlineWidth: 2, outlineOffset: 2, outlineStyle: "solid" },
  label: { ...textStyles.label, textAlign: "center", flexShrink: 1 },
});
