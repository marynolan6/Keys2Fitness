import { useEffect, useState, type ReactNode } from "react";
import { Animated, Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useReducedMotion } from "@/components/Motion";
import { colors, radii } from "@/theme";

type Props = Omit<PressableProps, "children" | "style" | "onPressIn" | "onHoverIn" | "onPressOut"> & {
  style: StyleProp<ViewStyle>;
  pressColor?: string;
  // An inset face clips the tint to its own shape, inside the larger touch target.
  children: ReactNode | ((tint: ReactNode) => ReactNode);
};

export function PulsePressable({ children, style, pressColor = colors.pressTint, disabled, ...props }: Props) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (disabled || reduced) opacity.setValue(0);
    return () => opacity.stopAnimation();
  }, [opacity, reduced, disabled]);

  function highlight() {
    if (disabled || reduced) return;
    opacity.setValue(1);
    Animated.timing(opacity, { toValue: 0, duration: 340, useNativeDriver: Platform.OS !== "web" }).start();
  }

  const inset = typeof children === "function";
  const borderRadius = inset ? undefined : StyleSheet.flatten(style)?.borderRadius ?? radii.button;
  const fill = [StyleSheet.absoluteFill, { borderRadius, backgroundColor: pressColor }];
  return <Pressable accessibilityRole="button" {...props} style={style} disabled={disabled} onHoverIn={highlight} onPressIn={highlight}>
    {({ pressed }) => {
      // A previously animated native view can retain zero opacity when reduced motion turns on.
      const tint = !disabled && (reduced
        ? pressed && <View pointerEvents="none" aria-hidden style={fill} />
        : <Animated.View pointerEvents="none" aria-hidden style={[fill, { opacity }]} />);
      return inset ? children(tint) : <>{tint}{children}</>;
    }}
  </Pressable>;
}
