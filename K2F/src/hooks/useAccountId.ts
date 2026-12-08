import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { accounts } from "@/lib/firebase";

export function useAccountId() {
  const [uid, setUid] = useState<string | null>();
  useEffect(() => accounts ? onAuthStateChanged(accounts.auth, (user) => setUid(user?.uid ?? null)) : undefined, []);
  return uid;
}
