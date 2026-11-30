import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, View } from "react-native";
import { BrandedPage } from "@/components/BrandedPage";
import { BackButton } from "@/components/BackButton";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { resolveWorkoutById } from "@/workouts/workoutAssignmentLookup";
import { prescriptionLabel } from "@/workouts/workoutLabels";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";

export default function ExerciseDetails() {
  const router = useRouter();
  const { workoutId, exerciseId } = useLocalSearchParams<{ workoutId: string; exerciseId: string }>();
  const { status, data, error } = useWorkoutLibraryState();
  const exercise = status === "ready" ? resolveWorkoutById(data, workoutId, data.previewClientId)?.exercises.find((row) => row.id === exerciseId) : undefined;
  return <BrandedPage underNativeHeader title={status === "loading" ? "Loading exercise…" : exercise?.name ?? "Exercise unavailable"}>
    <BackButton accessibilityLabel="Back from exercise details" onPress={() => router.canGoBack() ? router.back() : router.replace("/client/home")} />
    {status === "error" ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text>
      <BuilderButton label="Retry workout library" onPress={() => { void workoutLibrary.load(); }} /></> :
      exercise ? <View style={styles.card}>
        <Text style={styles.label}>{prescriptionLabel(exercise)}</Text>
        <Text style={styles.muted}>{exercise.instructions || "No instructions for this exercise yet."}</Text>
      </View> : status === "ready" && <Text style={styles.muted}>This exercise is not in your assigned workout.</Text>}
  </BrandedPage>;
}
