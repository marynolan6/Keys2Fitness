import { useBottomTabBarHeight } from "expo-router/js-tabs";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Modal } from "@/components/Motion";
import { ActionButton } from "@/components/ActionButton";

import { WorkoutCoachNoteCard } from "@/components/WorkoutCoachNoteCard";
import { SheetHeading } from "@/components/BackButton";
import { colors, layout, radii, spacing, typography } from "@/theme";
import type { WorkoutCoachNote } from "@/workouts/coachNote";

type Props = {
  note: WorkoutCoachNote;
  sessionLabel: string;
  visible: boolean;
  // Reassures the client that the workout is untouched, e.g. "Workout running · 12:34 · 2 of 4 exercises complete".
  statusText: string;
  onClose: () => void;
};

// Shown over the workout screen (never a navigation), so the timer, sets, and progress stay exactly as they were.
export function CoachNoteSheet({ note, sessionLabel, visible, statusText, onClose }: Props) {
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Close coach's note"
          onPress={onClose}
        />
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.header}><SheetHeading backLabel="Back to workout" onBack={onClose}>Workout</SheetHeading></View>
          <ScrollView contentContainerStyle={styles.content}>
            <WorkoutCoachNoteCard note={note} sessionLabel={sessionLabel} style={styles.card} />
            <Text accessibilityLiveRegion="polite" style={styles.status}>
              {statusText}
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

type ButtonProps = {
  onPress: () => void;
};

// Floating shortcut to the note while the inline note card is scrolled out of view.
export function CoachNoteButton({ onPress }: ButtonProps) {
  const barHeight = useBottomTabBarHeight();
  return (
    <ActionButton label="Coach's note" accessibilityLabel="Open coach's note" onPress={onPress}
      accessibilityHint="Shows the note without leaving or pausing your workout" style={[styles.fab, { bottom: barHeight + spacing.lg }]} />
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    maxHeight: "85%",
    maxWidth: layout.maxContentWidth,
    paddingBottom: spacing.lg,
    width: "100%",
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  card: {
    marginBottom: 0,
  },
  status: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: spacing.md,
    textAlign: "center",
  },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  fab: {
    position: "absolute",
    right: spacing.md,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
});
