import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Modal } from "@/components/Motion";

import { ExerciseVideoSection } from "@/components/ExerciseVideo";
import { BuilderButton } from "@/components/WorkoutBuilderControls";
import { getExerciseOptions, hasLoggedSets, isUsingAlternative } from "@/workouts/exerciseAlternative";
import type { WorkoutExercise } from "@/workouts/workout";
import { colors, layout, radii, spacing, typography } from "@/theme";

type AlternativeExerciseModalProps = {
  exercise: WorkoutExercise | null;
  // True when the workout is not running, so the client can browse but not switch.
  disabled: boolean;
  onChoose: (useAlternative: boolean) => void;
  onClose: () => void;
};

// K2F-112: lists the assigned exercise and the coach's alternative for it.
export function AlternativeExerciseModal({ exercise, disabled, onChoose, onClose }: AlternativeExerciseModalProps) {
  const options = exercise ? getExerciseOptions(exercise) : [];
  const usingAlternative = exercise ? isUsingAlternative(exercise) : false;

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={exercise !== null}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Alternative exercises</Text>
            <Pressable accessibilityLabel="Close alternative exercises" accessibilityRole="button" onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeButtonText}>Close</Text>
            </Pressable>
          </View>

          {exercise && (
            <ScrollView contentContainerStyle={styles.content}>
              <Text accessibilityRole="header" style={styles.title}>Options for {exercise.name}</Text>
              {options.length === 0 ? (
                <Text style={[styles.body, styles.emptyText]}>Your coach has not added an alternative for this exercise.</Text>
              ) : <>
                <Text style={styles.body}>Choose one. Either counts as this exercise in your workout progress.</Text>
                {disabled && <Text style={styles.notice}>Start or resume the workout to switch exercises.</Text>}
                {!disabled && hasLoggedSets(exercise) && (
                  <Text style={styles.notice}>Switching clears the sets you logged for this exercise.</Text>
                )}
                {options.map((option) => {
                  const selected = option.isAlternative === usingAlternative;
                  return (
                    <View key={option.isAlternative ? "alternative" : "assigned"} style={[styles.optionCard, selected && styles.optionSelected]}>
                      <Text style={styles.tag}>{option.isAlternative ? "ALTERNATIVE" : "ASSIGNED"}{selected ? " · CURRENT CHOICE" : ""}</Text>
                      <Text style={styles.optionName}>{option.name}</Text>
                      <Text style={[styles.body, !option.instructions && styles.emptyText]}>
                        {option.instructions ?? "No instructions for this exercise yet."}
                      </Text>
                      <ExerciseVideoSection exerciseName={option.name} />
                      <BuilderButton
                        label={selected ? `Doing ${option.name}` : `Use ${option.name}`}
                        accessibilityLabel={selected ? `${option.name} is your current choice` : `Use ${option.name} in place of ${options.find((other) => other !== option)!.name}`}
                        secondary={!selected}
                        selected={selected}
                        disabled={disabled || selected}
                        onPress={() => onChoose(option.isAlternative)}
                      />
                    </View>
                  );
                })}
              </>}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { alignItems: "center", backgroundColor: colors.overlay, flex: 1, justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: colors.surface, borderTopLeftRadius: radii.card, borderTopRightRadius: radii.card,
    maxHeight: "88%", width: "100%",
  },
  header: {
    alignItems: "center", borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: "row",
    justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: spacing.lg,
  },
  eyebrow: { color: colors.textMuted, fontSize: typography.label, fontWeight: "700" },
  closeButton: {
    alignItems: "center", borderRadius: radii.button, justifyContent: "center",
    minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, paddingHorizontal: spacing.sm,
  },
  closeButtonText: { color: colors.primaryDark, fontSize: typography.label, fontWeight: "700" },
  content: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xl },
  title: { color: colors.text, fontSize: typography.title, fontWeight: "300" },
  body: { color: colors.textMuted, fontSize: typography.body, lineHeight: typography.bodyLineHeight },
  emptyText: { fontStyle: "italic" },
  notice: { color: colors.text, fontSize: typography.label, fontWeight: "700" },
  optionCard: {
    backgroundColor: colors.surfaceMuted, borderColor: colors.border, borderRadius: radii.button,
    borderWidth: 1, gap: spacing.sm, padding: spacing.md,
  },
  optionSelected: { borderColor: colors.primary },
  tag: { color: colors.primaryDark, fontSize: typography.caption, fontWeight: "700", letterSpacing: 1 },
  optionName: { color: colors.text, fontSize: typography.heading, fontWeight: "700" },
  pressed: { opacity: 0.7 },
});
