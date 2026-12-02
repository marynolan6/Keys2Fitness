import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { TabScrollView } from "@/components/TabScrollView";
import { BackButton } from "@/components/BackButton";
import { DemoWorkoutClientPicker } from "@/components/DemoWorkoutClientPicker";
import { ThemedBackground } from "@/components/ThemedBackground";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WorkoutHistorySection } from "@/components/WorkoutHistorySection";
import { useClientWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { layout, spacing } from "@/theme";

export default function WorkoutHistoryScreen() {
  const router = useRouter();
  const history = useClientWorkoutHistory();
  const insets = useSafeAreaInsets();
  return <ThemedBackground>
    <TabScrollView contentContainerStyle={[styles.screen, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.content}>
        <K2FBrand />
        <PageTitle>Workout history</PageTitle>
        <BackButton accessibilityLabel="Back from workout history" onPress={() => router.canGoBack() ? router.back() : router.replace("/client/home")} />
        <DemoWorkoutClientPicker />
        <WorkoutHistorySection title="Recorded workouts" history={history} />
      </View>
    </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  screen: { padding: spacing.md },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", gap: spacing.md },
});
