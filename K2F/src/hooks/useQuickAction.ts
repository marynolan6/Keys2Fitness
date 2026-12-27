import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useEffect, useEffectEvent, useRef } from "react";

// Each destination has one shortcut. A new request must also work on an already focused tab.
export function useQuickAction(run: () => void, ready = true) {
  const { quick } = useLocalSearchParams<{ quick?: string }>();
  const focused = useIsFocused();
  const consumed = useRef<string>(undefined);
  const perform = useEffectEvent(run);
  useEffect(() => {
    if (!focused || !ready || !quick || consumed.current === quick) return;
    consumed.current = quick;
    router.setParams({ quick: undefined });
    perform();
  }, [focused, ready, quick]);
}
