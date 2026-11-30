import { useLocalSearchParams, useRouter } from "expo-router";
import { WorkoutCalendar } from "@/components/WorkoutCalendar";

export default function CoachCalendar() {
  const router = useRouter();
  const { clientId, from } = useLocalSearchParams<{ clientId?: string; from?: string }>();
  return <WorkoutCalendar coach clientId={clientId} onBack={() => {
    if (clientId && from === "client-workouts") router.dismissTo({ pathname: "/coach-client/[clientId]/workouts", params: { clientId } });
    else if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/coach/workouts", params: clientId ? { clientId } : {} });
  }} />;
}
