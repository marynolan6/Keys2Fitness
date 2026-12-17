import { useEffect, useState, type PropsWithChildren } from "react";
import { Animated, Platform } from "react-native";
import { useReducedMotion } from "@/components/Motion";

export function ConfirmationPulse({ children }: PropsWithChildren) {
  const [pulse] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const animation = Animated.timing(pulse, { toValue: 1, duration: 280, useNativeDriver: Platform.OS !== "web" });
    animation.start();
    return () => animation.stop();
  }, [pulse, reduced]);
  if (reduced) return children;
  const scale = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.025, 1] });
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
