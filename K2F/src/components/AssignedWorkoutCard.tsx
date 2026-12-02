import { Pressable, StyleSheet, Text, View } from "react-native";

import { actionColors, colors, layout, radii, spacing, textStyles, typography } from "@/theme";
import type { AssignedWorkout } from "@/workouts/workout";
import { countLabel } from "@/workouts/workoutLabels";
import { getWorkoutCardLabels, type WorkoutSession } from "@/workouts/workoutSessionModel";

type Props = {
  workout: AssignedWorkout | null;
  onOpen: (workoutId: string, resume: boolean) => void;
  session?: WorkoutSession | null;
};

export function AssignedWorkoutCard({ workout, onOpen, session = null }: Props) {
  if (!workout) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>No workout scheduled today</Text>
        <Text style={styles.summary}>Find upcoming and unscheduled workouts in your calendar.</Text>
      </View>
    );
  }

  const labels = getWorkoutCardLabels(workout, session);
  const summary = [
    workout.scheduleLabel?.trim(),
    countLabel(workout.exercises.length, "exercise"),
    workout.durationMinutes != null && workout.durationMinutes > 0
      ? `${workout.durationMinutes} min`
      : undefined,
  ].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${labels.action}: ${workout.title}. ${labels.status}. ${summary}`}
      accessibilityHint={labels.continuing ? "Continues your saved workout progress" : "Opens the assigned workout details"}
      onPress={() => onOpen(workout.id, labels.continuing)}
      style={({ pressed }) => [styles.card, styles.featured, pressed && styles.pressed]}
    >
      <Text style={styles.status}>{labels.status}</Text>
      <Text style={textStyles.page}>{workout.title}</Text>
      <Text style={styles.summary}>{summary}</Text>
      <View style={styles.action}>
        <Text style={styles.actionText}>{labels.action} →</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  status: { color: colors.primaryDark, fontSize: typography.label, fontWeight: "700" },
  featured: { borderLeftWidth: spacing.xs, borderLeftColor: colors.primaryDark },
  title: textStyles.section,
  summary: { color: colors.textMuted, fontSize: typography.body },
  action: {
    backgroundColor: actionColors.primary.fill,
    borderRadius: radii.button,
    padding: spacing.sm,
    minHeight: layout.minTouchTarget,
    justifyContent: "center",
    marginTop: spacing.sm,
    alignItems: "center",
  },
  actionText: { color: colors.surface, fontSize: typography.body, fontWeight: "700" },
});
