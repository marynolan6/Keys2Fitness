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
      {/* Workout heading and status badge */}
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow}>TODAY'S WORKOUT</Text>

        <View style={styles.statusBadge}>
          <Text style={styles.status}>{labels.status}</Text>
        </View>
      </View>

      <Text style={textStyles.page}>{workout.title}</Text>

      {/* Display workout information */}
      <View style={styles.details}>
        <Text style={styles.summary}>{summary}</Text>
      </View>
        <ActionFace style={styles.action} pressed={pressed} label={`${labels.action} →`}>{tint}</ActionFace>
      </>}
    </PulsePressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...card,
    gap: spacing.sm,
    borderRadius: 20,
  },

  // Main workout card
  featured: {
    ...featuredCard,
    backgroundColor: "#F4FAFC",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#CDE3EA",
    padding: 20,
    gap: spacing.md,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  eyebrow: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },

  // Rounded workout status badge
  statusBadge: {
    backgroundColor: "#DDEFF3",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  status: {
    color: colors.primaryDark,
    fontSize: typography.label,
    fontWeight: "700",
  },

  title: textStyles.section,

  details: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DAE7EB",
  },

  summary: {
    color: colors.textMuted,
    fontSize: typography.body,
  },

  action: {
    marginTop: spacing.xs,
    borderRadius: 12,
  },
});
