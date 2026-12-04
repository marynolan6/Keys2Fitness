import { Text, View } from "react-native";
import { getCoachClientCheckIns } from "@/checkins/coachCheckIns";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";

export function CoachClientCheckInSummary({ clientId }: { clientId: string }) {
  const [latest] = getCoachClientCheckIns(clientId);
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>Workout completion</Text>
    {latest ? <>
      <Text style={styles.label}>{latest.workoutsCompleted} of {latest.workoutsScheduled} scheduled workouts completed</Text>
      <Text style={styles.muted}>Latest sample check-in: {latest.date}</Text>
    </> : <Text style={styles.muted}>No check-ins yet for this client.</Text>}
  </View>;
}

export function CoachCheckInDetails({ entry }: { entry: ReturnType<typeof getCoachClientCheckIns>[number] }) {
  return <>
    <Text style={styles.muted}>Weight: {entry.weight != null ? `${entry.weight} lb` : "Not provided"}</Text>
    <Text style={styles.muted}>Workouts: {entry.workoutsCompleted != null && entry.workoutsScheduled != null
      ? `${entry.workoutsCompleted} of ${entry.workoutsScheduled} completed` : "Not provided"}</Text>
    <Text style={styles.muted}>Notes: {entry.notes || "No notes submitted"}</Text>
  </>;
}
