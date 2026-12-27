import { StyleSheet, Text, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";

import { ActionFace } from "@/components/ActionButton";
import { card, featuredCard } from "@/surfaces";
import { actionColors, colors, spacing, textStyles, typography } from "@/theme";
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
    <PulsePressable card
      accessibilityLabel={`${labels.action}: ${workout.title}. ${labels.status}. ${summary}`}
      accessibilityHint={labels.continuing ? "Continues your saved workout progress" : "Opens the assigned workout details"}
      onPress={() => onOpen(workout.id, labels.continuing)}
      pressColor={actionColors.primary.pressed}
      style={styles.featured}
    >
      {(tint, pressed) => <>
        <Text style={styles.status}>{labels.status}</Text>
        <Text style={textStyles.page}>{workout.title}</Text>
        <Text style={styles.summary}>{summary}</Text>
        <ActionFace style={styles.action} pressed={pressed} label={`${labels.action} →`}>{tint}</ActionFace>
      </>}
    </PulsePressable>
  );
}

const styles = StyleSheet.create({
  card: { ...card, gap: spacing.sm },
  status: { color: colors.primaryDark, fontSize: typography.label, fontWeight: "700" },
  featured: { ...featuredCard, gap: spacing.sm },
  title: textStyles.section,
  summary: { color: colors.textMuted, fontSize: typography.body },
  action: { marginTop: spacing.sm + spacing.xs },
});
