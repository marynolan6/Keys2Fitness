import { Stack, useRouter } from "expo-router";
import { WorkoutCalendar } from "@/components/WorkoutCalendar";

export default function ClientCalendar() {
  const router = useRouter();
  return <><Stack.Screen options={{ headerShown: false }} />
    <WorkoutCalendar onBack={() => router.canGoBack() ? router.back() : router.replace("/client/home")} /></>;
}
