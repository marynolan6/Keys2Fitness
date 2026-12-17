import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { spacing } from "@/theme";

export function MediaSheet({ title, children, footer, onClose }: { title: string; children: ReactNode; footer: ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={[styles.overlay, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.sm }]}>
      <View accessibilityViewIsModal style={styles.modal}>
        <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
        <ScrollView contentContainerStyle={styles.field} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        {footer}
      </View>
    </View>
  </Modal>;
}
