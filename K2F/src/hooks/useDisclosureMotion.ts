import { useEffect, useEffectEvent, useState } from "react";
import { Animated, Easing, Platform } from "react-native";
import { useReducedMotion } from "@/components/Motion";

// Reverse from the current position on a second tap. Only a completed exit can close the view.
export function useDisclosureMotion({ open, ready, animateHeight, onClosed }: {
  open: boolean; ready: boolean; animateHeight?: boolean; onClosed: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  const finish = useEffectEvent(onClosed);
  useEffect(() => {
    if (!ready) return;
    const transition = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reduced ? 0 : open ? 230 : 170,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: !animateHeight && Platform.OS !== "web",
    });
    transition.start(({ finished }) => { if (finished && !open) finish(); });
    return () => transition.stop();
  }, [ready, open, progress, animateHeight, reduced]);
  return progress;
}
