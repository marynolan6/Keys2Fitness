import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, Text, View } from "react-native";
import { TabScrollView } from "@/components/TabScrollView";
import { reloadCoachClients, useCoachClientsState } from "@/clients/clientStore";
import { DemoWorkoutClientPicker } from "@/components/DemoWorkoutClientPicker";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { BuilderButton } from "@/components/WorkoutBuilderControls";
import DailyNutritionSummary from "@/components/nutrition/DailyNutritionSummary";
import { nutritionRepository, useClientNutrition } from "@/nutrition/nutritionStore";
import { useWorkoutLibraryState, workoutLibrary } from "@/workouts/workoutLibraryStore";
import { layout, spacing, textStyles } from "@/theme";

export default function NutritionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const library = useWorkoutLibraryState();
  const { clients, loadStatus } = useCoachClientsState();
  const clientId = library.data.previewClientId;
  const client = clients.find((item) => item.id === clientId);
  const nutrition = useClientNutrition(clientId);
  return <ThemedBackground>
    <Stack.Screen options={{ headerShown: false }} />
    <TabScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]} keyboardShouldPersistTaps="handled">
      <SectionMasthead backLabel="Back from nutrition" onBack={() => router.canGoBack() ? router.back() : router.replace("/client/home")} />
      <PageTitle>Nutrition</PageTitle>
      {library.status === "loading" ? <Text style={styles.body}>Loading demo client…</Text>
        : library.status === "error" ? <>
          <Text accessibilityRole="alert" style={styles.body}>{library.error}</Text>
          <BuilderButton label="Retry demo client" onPress={() => { void workoutLibrary.load(); }} />
        </> : <>
          {loadStatus === "loading" ? <Text style={styles.body}>Loading demo client…</Text>
            : loadStatus === "error" ? <><Text accessibilityRole="alert" style={styles.body}>Could not load demo clients.</Text>
              <BuilderButton label="Retry client list" onPress={reloadCoachClients} /></>
            : !client || !nutrition ? <Text style={styles.body}>Nutrition is unavailable for this demo client.</Text>
            : <View key={`${clientId}:${date ?? ""}`}>
              <Text style={styles.context}>Demo plan for {client.name}</Text>
              <DailyNutritionSummary diary={nutrition} initialDate={date} clientName={client.name}
                onLibraryChange={(food, action) => nutritionRepository.changeSavedFood(clientId, food, action)}
                saveEntry={(food, editing, saveToLibrary) => nutritionRepository.saveEntry(clientId, food, editing, saveToLibrary)}
                deleteEntry={(id) => nutritionRepository.removeEntry(clientId, id)} />
            </View>}
          <DemoWorkoutClientPicker context="nutrition" />
        </>}
    </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.md, gap: spacing.sm },
  context: { ...textStyles.meta, marginBottom: spacing.sm },
  body: textStyles.body,
});
