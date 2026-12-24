import { ScrollView, Text, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCoachClientsState } from "@/clients/clientStore";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { spacing } from "@/theme";
import { useWorkoutLibraryState } from "@/workouts/workoutLibraryStore";
import { useWorkoutPreview } from "@/hooks/useWorkoutPreview";

export function DemoWorkoutClientPicker({ context = "workout" }: { context?: "workout" | "nutrition" }) {
  const state = useWorkoutLibraryState();
  const { clients, loadStatus } = useCoachClientsState();
  const insets = useSafeAreaInsets();
  const preview = useWorkoutPreview();
  const { busy } = preview;
  if (state.status !== "ready") return null;
  const selected = clients.find((client) => client.id === state.data.previewClientId);
  return <View style={styles.card}>
    <Text style={styles.muted}>Demo {context} client: {selected?.name ?? state.data.previewClientId}</Text>
    <BuilderButton label="Change demo client" accessibilityLabel={`Change demo ${context} client`} secondary onPress={() => preview.dispatch({ type: "open" })} />
    <Modal visible={preview.visible} transparent animationType="fade" onRequestClose={() => preview.dispatch({ type: "close" })}>
      <View style={[styles.overlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
        <View accessibilityViewIsModal style={styles.modal}>
          <Text style={styles.heading}>Demo {context} preview</Text>
          <Text style={styles.muted}>Preview this client&apos;s sample workouts, history, messages and nutrition.</Text>
          <ScrollView contentContainerStyle={styles.field}>
            {loadStatus !== "ready" && <Text style={styles.error}>Demo clients are not available right now.</Text>}
            {loadStatus === "ready" && clients.map((client) => <PulsePressable key={client.id} accessibilityRole="radio"
              accessibilityLabel={`Preview ${context === "nutrition" ? "nutrition" : "workouts"} for ${client.name}`} accessibilityState={{ selected: client.id === state.data.previewClientId, disabled: busy }}
              disabled={busy} onPress={() => { void preview.choose(client.id); }} style={styles.catalogRow}>
              <Text style={styles.label}>{client.name}</Text>
            </PulsePressable>)}
          </ScrollView>
          {preview.state.status === "error" && <Text accessibilityRole="alert" style={styles.error}>{preview.state.message}</Text>}
          <BuilderButton label="Close" accessibilityLabel="Close demo client picker" secondary disabled={busy} onPress={() => preview.dispatch({ type: "close" })} />
        </View>
      </View>
    </Modal>
  </View>;
}
