import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionRow } from "@/components/ActionButton";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { spacing } from "@/theme";
import { assignmentTarget, type AssignmentTarget, type ClientWorkoutAssignment } from "@/workouts/workoutLibraryModel";
import { workoutLibrary } from "@/workouts/workoutLibraryStore";

type Removal = { target: AssignmentTarget; title: string; clientName: string; date: string };

export function AssignedWorkoutActions({ assignment, title, clientName, onRemoved, disabled = false, fromClientList = false }: {
  assignment: ClientWorkoutAssignment; title: string; clientName: string; onRemoved: () => void; disabled?: boolean; fromClientList?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [review, setReview] = useState<Removal | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const date = new Date(assignment.assignedAt).toLocaleString();
  const cancel = () => { if (!pending.current) setReview(null); };

  async function confirm() {
    if (!review || pending.current) return;
    pending.current = true; setSaving(true); setError("");
    try {
      await workoutLibrary.removeAssignment(review.target);
      setReview(null); onRemoved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The assignment could not be removed. Try again.");
    } finally { pending.current = false; setSaving(false); }
  }

  return <>
    {(assignment.revision ?? 0) > 0 && <Text accessibilityLiveRegion="polite" style={styles.muted}>Assignment changes saved on this device.</Text>}
    <ActionRow>
      <BuilderButton label="Edit assignment" secondary disabled={disabled} accessibilityLabel={`Edit ${title} for ${clientName}, assigned ${date}`}
        onPress={() => router.push({ pathname: "/coach/workouts/editor", params: { assignmentId: assignment.id, clientId: assignment.clientId,
          ...(fromClientList && { returnTo: "client-workouts" }) } })} />
      <BuilderButton label="Remove assignment" danger disabled={disabled} accessibilityLabel={`Remove ${title} from ${clientName}, assigned ${date}`}
        onPress={() => { setError(""); setReview({ target: assignmentTarget(assignment), title, clientName, date }); }} />
    </ActionRow>
    {review && <Modal visible transparent animationType="fade" onRequestClose={cancel}>
      <View style={[styles.overlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
        <View accessibilityViewIsModal style={styles.modal}>
          <ScrollView contentContainerStyle={styles.field}>
            <Text accessibilityRole="header" style={styles.heading}>Remove assignment?</Text>
            <Text style={styles.label}>{review.title} · {review.clientName}</Text>
            <Text style={styles.muted}>Assigned {review.date}</Text>
            <Text style={styles.muted}>This removes the workout from this client. Their workout history, the library template and other assignments stay the same.</Text>
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </ScrollView>
          <BuilderButton label="Keep assignment" secondary disabled={saving} onPress={cancel} />
          <BuilderButton label={saving ? "Removing…" : "Confirm removal"} danger disabled={saving} onPress={confirm} />
        </View>
      </View>
    </Modal>}
  </>;
}
