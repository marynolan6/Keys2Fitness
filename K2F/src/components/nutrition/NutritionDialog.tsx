import { useRef, type PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { useKeyboardTop } from "@/components/KeyboardViewport";
import { Modal } from "@/components/Motion";
import { ActionRow } from "@/components/ActionButton";
import { SheetHeading } from "@/components/BackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

export function NutritionDialog({ title, children, onClose, onBack, closeLabel, primary, message }: PropsWithChildren<{
  title: string; onClose: () => void; onBack?: () => void; closeLabel: string; message?: string; primary?: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean };
}>) {
  const insets = useSafeAreaInsets();
  const keyboardTop = useKeyboardTop();
  const scroll = useRef<ScrollViewInstance>(null);
  // Wait for the new scroll range after the keyboard or a validation message changes the layout.
  function revealField() { requestAnimationFrame(scrollToInput); }
  function scrollToInput() {
    const view = scroll.current;
    if (!view) return;
    const input = Platform.OS === "web" ? document.activeElement?.closest("input, textarea") : TextInput.State.currentlyFocusedInput();
    if (!input || !view.isConnected) return;
    const bounds = view.getBoundingClientRect();
    const field = input.getBoundingClientRect();
    const top = input.parentElement?.getBoundingClientRect().top ?? field.top;
    if (field.bottom + spacing.sm <= bounds.bottom && top >= bounds.top) return;
    const offset = field.top - bounds.top - (bounds.height - field.height) / 2;
    view.scrollTo({ y: Math.max(0, view.scrollTop + offset), animated: false });
  }
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onBack ?? onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={sheet.backdrop}>
      <View style={[sheet.frame, { maxHeight: Platform.OS === "ios" ? undefined : keyboardTop,
        paddingTop: spacing.sm + insets.top, paddingBottom: spacing.sm + (keyboardTop ? 0 : insets.bottom),
        paddingLeft: spacing.sm + insets.left, paddingRight: spacing.sm + insets.right }]}>
        <View accessibilityViewIsModal style={sheet.card}>
          <View style={sheet.header}>
            {onBack ? <SheetHeading backLabel="Back to food picker" onBack={onBack}>{title}</SheetHeading>
              : <Text accessibilityRole="header" style={textStyles.section}>{title}</Text>}
          </View>
          <ScrollView ref={scroll} style={sheet.scroll} contentContainerStyle={sheet.body} keyboardShouldPersistTaps="handled"
            onFocus={revealField} onLayout={revealField} onContentSizeChange={revealField}>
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
  header: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  scroll: { minHeight: 0, flexGrow: 0, flexShrink: 1 },
  // Leave room inside the scrolling edges for the keyboard focus outline.
  body: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  footer: { flexShrink: 0, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
