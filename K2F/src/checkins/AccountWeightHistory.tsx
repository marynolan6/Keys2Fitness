import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { addDoc, collection, deleteDoc, deleteField, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import type { AccountServices } from "@/lib/firebase";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CheckInForm } from "@/components/CheckInForm";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";
import { colors, radii, spacing, textStyles } from "@/theme";
import { formatShortGoalDate, formatMeasurement, formatSignedMeasurement } from "@/goals/goal";
import { CHECK_IN_MEASUREMENTS, draftFromCheckIn, emptyCheckInDraft, localDateString, readStoredCheckIn, type CheckInDraft,
  type CheckInValues, type StoredCheckIn } from "./checkInForm";

export function AccountWeightHistory({ userId, auth, db }: AccountServices & { userId: string | null | undefined }) {
  const [entries, setEntries] = useState<StoredCheckIn[] | null>(null);
  const [error, setError] = useState("");
  const [action, setAction] = useState<{ kind: "form"; id?: string; draft: CheckInDraft } | { kind: "delete"; id: string; date: string } | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const { saved, confirmSave } = useSaveConfirmation(() => setAction(null));
  useEffect(() => {
    if (!userId) return;
    return onSnapshot(query(collection(db, "users", userId, "weightEntries"), orderBy("date", "desc"), limit(5)),
      (snapshot) => { setEntries(snapshot.docs.flatMap((item) => readStoredCheckIn(item.id, item.data()) ?? [])); setError(""); },
      () => setError("Unable to load your weight history."));
  }, [db, userId]);
  function edit(entry?: StoredCheckIn) {
    setFormError(""); setAction(entry ? { kind: "form", id: entry.id, draft: draftFromCheckIn(entry.date, entry.weightLb, entry.measurementsIn) }
      : { kind: "form", draft: emptyCheckInDraft(localDateString()) });
  }
  async function save({ date, weightLb, measurementsIn }: CheckInValues) {
    if (saving || saved || action?.kind !== "form") return;
    if (!userId || auth.currentUser?.uid !== userId) { setFormError("Sign in to save a check-in."); return; }
    const hasMeasurements = Object.keys(measurementsIn).length > 0;
    setFormError(""); setSaving(true);
    try {
      const values = { date, weightLb, unit: "lb" };
      if (action.id) await updateDoc(doc(db, "users", userId, "weightEntries", action.id), {
        ...values, measurementsIn: hasMeasurements ? measurementsIn : deleteField(), updatedAt: serverTimestamp() });
      else await addDoc(collection(db, "users", userId, "weightEntries"), {
        ...values, ...(hasMeasurements && { measurementsIn }), recordedAt: serverTimestamp() });
      confirmSave();
    } catch { setFormError("Unable to save your check-in. Please try again."); }
    finally { setSaving(false); }
  }
  async function remove(id: string) {
    if (saving) return;
    if (!userId || auth.currentUser?.uid !== userId) { setError("Sign in to delete a measurement."); return; }
    setError(""); setSaving(true);
    try { await deleteDoc(doc(db, "users", userId, "weightEntries", id)); setAction(null); }
    catch { setError("Unable to delete your measurement. Please try again."); }
    finally { setSaving(false); }
  }
  return <View style={styles.card}>
    <View style={styles.row}><Text accessibilityRole="header" style={textStyles.section}>{userId ? "Weight history" : "Your measurements"}</Text>
      {userId && !action && <ActionButton inline label="Add" secondary accessibilityLabel="Add check-in" onPress={() => edit()} />}
    </View>
    {userId && <Text style={textStyles.meta}>Saved to your signed-in account.</Text>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {action?.kind === "form" && <CheckInForm key={action.id ?? "new"} initialDraft={action.draft} today={localDateString()} isEditing={!!action.id} saving={saving}
      saved={saved} saveError={formError} onSave={save} onCancel={() => setAction(null)} />}
    {action?.kind === "delete" && <>
      <Text style={textStyles.label}>Permanently delete the measurement for {action.date}?</Text>
      <ActionRow>
        <ActionButton label="Keep measurement" secondary disabled={saving} onPress={() => setAction(null)} />
        <ActionButton label="Delete measurement" danger disabled={saving} onPress={() => remove(action.id)} />
      </ActionRow>
    </>}
    {userId === null ? <Text style={textStyles.meta}>Sign in to see your saved weight history.</Text>
      : !entries ? !error && <ActivityIndicator accessibilityLabel="Loading weight history" color={colors.primaryDark} />
      : !entries.length ? <Text style={textStyles.meta}>No weight history yet. Add a measurement to start tracking.</Text> : entries.map((entry, index) => {
        const previous = entries[index + 1];
        const measurements = CHECK_IN_MEASUREMENTS.flatMap(({ key, label }) => entry.measurementsIn[key] === undefined ? [] : `${label}: ${formatMeasurement(entry.measurementsIn[key], "in")}`);
        return <View key={entry.id} style={styles.entry}>
          <Text style={textStyles.label}>{formatShortGoalDate(entry.date)} · {formatMeasurement(entry.weightLb, "lb")}</Text>
          {!!measurements.length && <Text style={textStyles.meta}>{measurements.join(" · ")}</Text>}
          {previous && <Text style={textStyles.meta}>{formatSignedMeasurement(entry.weightLb - previous.weightLb, "lb")}</Text>}
          {!action && <ActionRow>
            <ActionButton label="Edit" secondary accessibilityLabel={`Edit measurement for ${entry.date}`} onPress={() => edit(entry)} />
            <ActionButton label="Delete" danger accessibilityLabel={`Delete measurement for ${entry.date}`} onPress={() => setAction({ kind: "delete", id: entry.id, date: entry.date })} />
          </ActionRow>}
        </View>;
      })}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, marginTop: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  entry: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.sm, gap: spacing.xs },
  error: { ...textStyles.meta, color: colors.danger },
});
