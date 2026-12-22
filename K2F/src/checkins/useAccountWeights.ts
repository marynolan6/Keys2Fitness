import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { accounts } from "@/lib/firebase";
import { readStoredCheckIn, type StoredCheckIn } from "./checkInForm";

export function useAccountWeights(userId: string | null | undefined) {
  const [history, setHistory] = useState<{ userId: string; entries?: StoredCheckIn[]; error?: string }>();
  useEffect(() => {
    if (!accounts || !userId) return;
    const weights = collection(accounts.db, "users", userId, "weightEntries");
    return onSnapshot(query(weights, orderBy("date", "desc"), limit(5)),
      snapshot => setHistory({ userId, entries: snapshot.docs.flatMap(item => readStoredCheckIn(item.id, item.data()) ?? []) }),
      () => setHistory({ userId, error: "Unable to load your weight history." }));
  }, [userId]);
  return history && history.userId === userId ? history : { entries: undefined, error: undefined };
}
