import { useEffect, useState, type PropsWithChildren } from "react";
import { Animated, Platform, StyleSheet } from "react-native";
import { useReducedMotion } from "@/components/Motion";
import { colors } from "@/theme";

function usePulse(duration = 280) {
  const [pulse] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const animation = Animated.timing(pulse, { toValue: 1, duration, useNativeDriver: Platform.OS !== "web" });
    animation.start();
    return () => animation.stop();
  }, [pulse, reduced, duration]);
  return reduced ? null : pulse;
}

export function FillPulse() {
  const pulse = usePulse(460);
  if (!pulse) return null;
  const opacity = pulse.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 1, 0] });
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.achievedDeep, opacity }]} />;
}

export function ConfirmationPulse({ children }: PropsWithChildren) {
  const pulse = usePulse();
  if (!pulse) return children;
  const scale = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.025, 1] });
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
