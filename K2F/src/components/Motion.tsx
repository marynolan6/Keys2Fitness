import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { AccessibilityInfo, Modal as NativeModal, type ModalProps } from "react-native";
import { motion } from "@/theme";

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

// Move a full-width fill inside the clipped track without resizing it on each frame.
export function useProgressMotion(percent: number) {
  const reduced = useReducedMotion();
  return {
    transform: [{ translateX: `${percent - 100}%` }],
    transitionProperty: "transform", transitionDuration: reduced ? 0 : motion.progress, transitionTimingFunction: "ease-out",
  } as const;
}
