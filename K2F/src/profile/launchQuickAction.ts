import { router } from "expo-router";
import { Alert, Platform } from "react-native";
import { conversations } from "@/messages/messageStore";
import { splitByStatus } from "@/videoReviews/videoReview";
import { canPreviewWorkout, resolveClientWorkout } from "@/workouts/workoutAssignmentLookup";
import { workoutLibrary } from "@/workouts/workoutLibraryStore";
import { loadActiveWorkoutSession } from "@/workouts/workoutSession";
import type { QuickAction } from "./quickActions";

function notify(title: string, message: string) {
  if (Platform.OS === "web") window.alert(message);
  else Alert.alert(title, message);
}

async function logExercise(quick: string) {
  try {
    await workoutLibrary.load();
    const library = workoutLibrary.getState();
    if (library.status !== "ready") throw new Error("Workout library unavailable");
    const clientId = library.data.previewClientId;
    const active = await loadActiveWorkoutSession(id => canPreviewWorkout(library.data, id, clientId));
    const workoutId = active?.workoutId ?? resolveClientWorkout(library.data, clientId)?.id;
    if (workoutLibrary.getState().data.previewClientId !== clientId) return;
    if (!workoutId) {
      notify("Log exercise", "No active or current workout. Check the calendar for assigned workouts.");
      return router.navigate("/client/home/calendar");
    }
    router.navigate({ pathname: "/client/home/workout/[workoutId]", params: { workoutId, quick } });
  } catch {
    notify("Workout unavailable", "Your saved workout could not be loaded. Please try again.");
  }
}

export function launchQuickAction(action: QuickAction) {
  const quick = String(Date.now());
  switch (action) {
    case "food": return router.navigate({ pathname: "/client/home/nutrition", params: { quick } });
    case "exercise": return void logExercise(quick);
    case "checkIn": return router.navigate({ pathname: "/client/progress", params: { quick } });
    case "goal": return router.navigate({ pathname: "/client/progress/goals", params: { quick } });
    case "workout": return router.navigate({ pathname: "/coach/workouts", params: { quick } });
    case "message": return router.navigate({ pathname: "/coach/messages", params: { quick } });
    case "review": {
      const videoId = splitByStatus(conversations.getVideos()).pending[0]?.id;
      return router.push(videoId ? { pathname: "/coach-videos/[videoId]", params: { videoId } } : "/coach-videos");
    }
    case "checkIns": return router.push("/coach-checkins");
  }
}
