import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";

import {
  AccessibilityInfo,
  Animated,
  Modal as NativeModal,
  Platform,
  type ModalProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { cancelAnimation, Easing, useSharedValue, withTiming } from "react-native-reanimated";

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

// SVG rings and chart paths share the same one-shot reveal. Subsequent
// readings catch up quickly, from the current animated fraction.
export function useAnimatedFraction(target: number) {
  const reduced = useReducedMotion();
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0;
  const progress = useSharedValue(reduced ? safeTarget : 0);
  const first = useRef(true);

  useEffect(() => {
    const duration = first.current ? motion.progressReveal : motion.progress;
    first.current = false;
    progress.set(reduced ? safeTarget : withTiming(safeTarget, {
      duration,
      easing: Easing.out(Easing.cubic),
    }));
    return () => cancelAnimation(progress);
  }, [progress, reduced, safeTarget]);

  return progress;
}

// Reusable entrance and press animation for dashboard cards.
type PopCardProps = {
  index?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: (handlers: {
    onPressIn: () => void;
    onPressOut: () => void;
  }) => ReactNode;
};

export function PopCard({
  index = 0,
  disabled = false,
  style,
  children,
}: PopCardProps) {
  const reduced = useReducedMotion();

  // Native animation values persist between renders.
  const [entryScale] = useState(() => new Animated.Value(1));
  const [pressScale] = useState(() => new Animated.Value(1));
  const [opacity] = useState(() => new Animated.Value(1));
  const [translateY] = useState(() => new Animated.Value(0));

  const nativeDriver = Platform.OS !== "web";

  // Animate cards into view one at a time.
  useEffect(() => {
    if (reduced) {
      entryScale.setValue(1);
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    entryScale.setValue(0.92);
    opacity.setValue(0.8);
    translateY.setValue(12);

    const animation = Animated.sequence([
      // Stagger the animation without delaying later cards too much.
      Animated.delay(Math.min(index * 65, 260)),

      Animated.parallel([
        Animated.spring(entryScale, {
          toValue: 1,
          friction: 6,
          tension: 90,
          useNativeDriver: nativeDriver,
        }),

        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 85,
          useNativeDriver: nativeDriver,
        }),

        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: nativeDriver,
        }),
      ]),
    ]);

    animation.start();

    return () => animation.stop();
  }, [
    index,
    reduced,
    entryScale,
    opacity,
    translateY,
    nativeDriver,
  ]);

  // Reset the press animation when motion is disabled.
  useEffect(() => {
    if (disabled || reduced) {
      pressScale.stopAnimation();
      pressScale.setValue(1);
    }

    return () => pressScale.stopAnimation();
  }, [disabled, reduced, pressScale]);

  // Shrink the card slightly when the user presses it.
  function onPressIn() {
    if (disabled || reduced) return;

    pressScale.stopAnimation();

    Animated.timing(pressScale, {
      toValue: motion.pressScale,
      duration: motion.pressIn,
      useNativeDriver: nativeDriver,
    }).start();
  }

  // Spring back to the normal size when released.
  function onPressOut() {
    if (disabled || reduced) return;

    pressScale.stopAnimation();

    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: nativeDriver,
    }).start();
  }

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [
            { translateY },
            {
              scale: Animated.multiply(
                entryScale,
                pressScale
              ),
            },
          ],
        },
      ]}
    >
      {children({ onPressIn, onPressOut })}
    </Animated.View>
  );
}
