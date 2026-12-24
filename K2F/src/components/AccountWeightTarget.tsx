import { useEffect, useState } from "react";
import { Text } from "react-native";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import type { AccountServices } from "@/lib/firebase";
import { localDateString, parseAmount } from "@/checkins/checkInForm";
import { ActionButton, ActionRow } from "./ActionButton";
import { MediaSheet } from "./MediaSheet";
import { BuilderField, builderStyles as styles } from "./WorkoutBuilderControls";

// This existing Firestore target belongs to the account, independently of the selected demo client.
type AccountTargetProps = AccountServices & { userId: string };

export function AccountWeightTarget(props: AccountTargetProps) {
  const [open, setOpen] = useState(false);
  return <>
    <ActionButton secondary label="Edit weight target" accessibilityLabel="Manage account weight target" onPress={() => setOpen(true)} />
    {open && <AccountWeightEditor {...props} onClose={() => setOpen(false)} />}
  </>;
}

function AccountWeightEditor({ userId, auth, db, onClose }: AccountTargetProps & { onClose: () => void }) {
  const [draft, setDraft] = useState<{ title: string; start: string; target: string; startDate: string } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    getDoc(doc(db, "users", userId, "goals", "current")).then((snapshot) => {
      const data = snapshot.data();
      if (active) setDraft({ title: typeof data?.title === "string" ? data.title : "Reach my target weight", start: String(data?.startWeightLb ?? ""),
        target: String(data?.targetWeightLb ?? ""), startDate: data?.startDate ?? localDateString() });
    }, () => { if (active) setError("Could not load your account target. Close and reopen to retry."); });
    return () => { active = false; };
  }, [db, userId]);
  function field(key: "title" | "start" | "target", value: string) { if (draft) setDraft({ ...draft, [key]: value }); setError(""); }
  async function save() {
    if (!draft || saving) return;
    if (auth.currentUser?.uid !== userId) { setError("Sign in again to save this account target."); return; }
    const start = parseAmount(draft.start, "Starting weight", "lb", 1000), target = parseAmount(draft.target, "Target weight", "lb", 1000);
    if (!draft.title.trim()) { setError("Enter a goal name."); return; }
    if ("error" in start) { setError(start.error); return; }
    if ("error" in target) { setError(target.error); return; }
    if (start.value === target.value) { setError("Choose a target different from your starting weight."); return; }
    setError(""); setSaving(true);
    try {
      await setDoc(doc(db, "users", userId, "goals", "current"), { title: draft.title.trim(), startWeightLb: start.value,
        targetWeightLb: target.value, startDate: draft.startDate, unit: "lb", updatedAt: serverTimestamp() }, { merge: true });
      onClose();
    } catch { setError("Unable to save your account target. Try again."); setSaving(false); }
  }
  const cancel = () => { if (!saving) onClose(); };
  return <MediaSheet title="Account weight target" onClose={cancel} footer={<ActionRow>
    <ActionButton label="Save account target" saving={saving} disabled={!draft} onPress={save} />
    <ActionButton label="Cancel" secondary disabled={saving} onPress={cancel} />
  </ActionRow>}>
    <Text style={styles.muted}>Saved to your signed-in account.</Text>
    {draft ? <>
      <BuilderField label="Goal name" value={draft.title} onChange={(value) => field("title", value)} disabled={saving} />
      <BuilderField label="Starting weight (lb)" keyboardType="decimal-pad" value={draft.start} onChange={(value) => field("start", value)} disabled={saving} />
      <BuilderField label="Target weight (lb)" keyboardType="decimal-pad" value={draft.target} onChange={(value) => field("target", value)} disabled={saving} />
    </> : !error && <Text style={styles.muted}>Loading account target…</Text>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </MediaSheet>;
}
