import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Modal } from "@/components/Motion";
import { ActionRow } from "@/components/ActionButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

export function NutritionDialog({ title, children, onClose, onBack = onClose, closeLabel, primary, message }: PropsWithChildren<{
  title: string; onClose: () => void; onBack?: () => void; closeLabel: string; message?: string; primary?: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean };
}>) {
  const insets = useSafeAreaInsets();
  // Android resizes the modal for the keyboard; iOS also needs safe-area padding.
  const safe = Platform.OS === "ios";
  return <Modal visible transparent animationType="fade" onRequestClose={onBack}>
    <KeyboardAvoidingView behavior={safe ? "padding" : undefined} style={sheet.backdrop}>
      <View style={[sheet.frame, { paddingTop: spacing.sm + (safe ? insets.top : 0), paddingBottom: spacing.sm + (safe ? insets.bottom : 0),
        paddingLeft: spacing.sm + insets.left, paddingRight: spacing.sm + insets.right }]}>
        <View accessibilityViewIsModal style={sheet.card}>
          <Text accessibilityRole="header" style={sheet.title}>{title}</Text>
          <ScrollView style={sheet.scroll} contentContainerStyle={sheet.body} keyboardShouldPersistTaps="handled">
            {children}
            {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
          </ScrollView>
          <View style={sheet.footer}>
            <ActionRow>
              {primary && <BuilderButton {...primary} />}
              <BuilderButton label={closeLabel} secondary onPress={onClose} />
            </ActionRow>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const sheet = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  frame: { flex: 1, minHeight: 0, justifyContent: "center", alignItems: "center" },
  card: { width: "100%", maxWidth: layout.maxContentWidth, maxHeight: "100%", minHeight: 0, flexShrink: 1, borderRadius: radii.card, backgroundColor: colors.surface },
  title: { ...textStyles.section, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  scroll: { minHeight: 0, flexGrow: 0, flexShrink: 1 },
  // Leave room inside the scrolling edges for the keyboard focus outline.
  body: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  footer: { flexShrink: 0, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
