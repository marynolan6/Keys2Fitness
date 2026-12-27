import { useEffect, useEffectEvent, useState } from "react";

// Keep the confirmation visible briefly before the editor closes. The write happens first.
export function useSaveConfirmation(close?: () => void) {
  const [saved, setSaved] = useState(false);
  const finish = useEffectEvent(() => close?.());
  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => { setSaved(false); finish(); }, 900);
    return () => clearTimeout(timeout);
  }, [saved]);
  return { saved, confirmSave: () => setSaved(true) };
}
