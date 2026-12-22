import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { Modal } from "@/components/Motion";
import { SheetHeading } from "@/components/BackButton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { spacing } from "@/theme";

export function MediaSheet({ title, children, footer, onClose, backLabel }: {
  title: string; children: ReactNode; footer?: ReactNode; onClose: () => void; backLabel?: string;
}) {
  const insets = useSafeAreaInsets();
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <View style={[styles.overlay, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.sm }]}>
        <View accessibilityViewIsModal style={styles.modal}>
          {backLabel ? <SheetHeading backLabel={backLabel} onBack={onClose}>{title}</SheetHeading>
            : <Text accessibilityRole="header" style={styles.heading}>{title}</Text>}
          <ScrollView contentContainerStyle={styles.field} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer}
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
