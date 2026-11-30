import { Text, View } from "react-native";
import { coachCheckIns } from "@/checkins/coachCheckIns";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";

export function CoachClientCheckInSummary({ clientId }: { clientId: string }) {
  const latest = coachCheckIns.find((entry) => entry.clientId === clientId);
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.heading}>Workout completion</Text>
    {latest ? <>
      <Text style={styles.label}>{latest.workoutsCompleted} of {latest.workoutsScheduled} scheduled workouts completed</Text>
      <Text style={styles.muted}>Latest sample check-in: {latest.date}</Text>
    </> : <Text style={styles.muted}>No check-ins yet for this client.</Text>}
  </View>;
}
