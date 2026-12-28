import { useEffect, useState, type ReactNode } from "react";
import { Animated, Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useReducedMotion } from "@/components/Motion";
import { colors, motion, radii, shadows } from "@/theme";

// Allow external press handlers for spring animations.
type Props = Omit<
  PressableProps,
  "children" | "style" | "onHoverIn"
> & {
      style: StyleProp<ViewStyle>;
      pressColor?: string;
      card?: boolean;
      // An inset face clips the tint to its own shape, inside the larger touch target.
      children: ReactNode | ((tint: ReactNode, pressed: boolean) => ReactNode);
};

export function PulsePressable({
  children,
  style,
  card,
  pressColor = colors.pressTint,
  disabled,
  onPressIn,
  onPressOut,
  ...props
}: Props) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (disabled || reduced) opacity.setValue(0);
    return () => opacity.stopAnimation();
  }, [opacity, reduced, disabled]);

  function highlight() {
    if (disabled || reduced) return;
    opacity.setValue(1);
    Animated.timing(opacity, { toValue: 0, duration: motion.pulse, useNativeDriver: Platform.OS !== "web" }).start();
  }

  const inset = typeof children === "function";
  const borderRadius = inset ? undefined : StyleSheet.flatten(style)?.borderRadius ?? radii.button;
  const fill = [StyleSheet.absoluteFill, { borderRadius, backgroundColor: pressColor }];
  return <Pressable accessibilityRole="button" {...props} disabled={disabled} onHoverIn={highlight}
  onPressIn={(event) => {
    highlight();
    onPressIn?.(event);
  }}
  onPressOut={onPressOut}

    style={card && !disabled && Platform.OS === "web" ? state => {
      // React Native Web supplies hovered for a pointer, but not for a touch.
      const hovered = "hovered" in state && state.hovered === true;
      return [style, hovered && { boxShadow: shadows.hover }, !reduced && {
        transition: `box-shadow ${motion.hover}ms, transform ${motion.hover}ms`, transform: [{ scale: hovered ? motion.hoverScale : 1 }],
      }];
    } : style}>
    {({ pressed }) => {
      // A previously animated native view can retain zero opacity when reduced motion turns on.
      const tint = !disabled && (reduced
        ? pressed && <View pointerEvents="none" aria-hidden style={fill} />
        : <Animated.View pointerEvents="none" aria-hidden style={[fill, { opacity }]} />);
      return inset ? children(tint, pressed && !disabled) : <>{tint}{children}</>;
    }}
  </Pressable>;
}
