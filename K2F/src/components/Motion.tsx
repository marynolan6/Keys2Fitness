import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { AccessibilityInfo, Animated, Modal as NativeModal, type ModalProps } from "react-native";

const ReducedMotion = createContext(true);
export function useReducedMotion() { return useContext(ReducedMotion); }

export function MotionProvider({ children }: PropsWithChildren) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let querying = true;
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      querying = false;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (querying) setReduced(value); }).catch(() => {});
    return () => { querying = false; sub?.remove(); };
  }, []);
  return <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>;
}

export function Modal({ animationType, ...props }: ModalProps) {
  const reduced = useReducedMotion();
  return <NativeModal {...props} animationType={reduced ? "none" : animationType} />;
}

// Start at the current reading instead of animating every bar from zero.
export function useAnimatedPercent(percent: number) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(percent));
  useEffect(() => {
    if (reduced) { value.setValue(percent); return; }
    const change = Animated.timing(value, { toValue: percent, duration: 150, useNativeDriver: false });
    change.start();
    return () => change.stop();
  }, [percent, reduced, value]);
  return value.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });
}
