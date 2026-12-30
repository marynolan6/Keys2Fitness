import { useEffect, useId, useRef, useState } from "react";
import { useIsFocused } from "expo-router";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { useReducedMotion } from "@/components/Motion";
import { colors, layout, motion, spacing, textStyles, typography } from "@/theme";

export type GoalRing = {
  id: string;
  // A missing reading is different from measured progress of 0%.
  fraction: number | null;
  percent: number | null;
  color: string;
  achieved: boolean;
};

const SIZE = 192;
const CENTER = SIZE / 2;
const MAX_DIAL = spacing.xl * 7;
const OUTER_RADIUS = 80;
const SINGLE_STROKE = 20;
const MULTI_STROKE = 15;
const RING_GAP = 6;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Replay the entrance only when the route becomes focused. Changes to
// actual measurements animate from the current value, not from zero.
function useRingSweep(target: number) {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const safeTarget = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0;
  const value = useSharedValue(reduced ? safeTarget : 0);
  const wasFocused = useRef(false);

  useEffect(() => {
    if (!focused) {
      wasFocused.current = false;
      cancelAnimation(value);
      return;
    }
    const entering = !wasFocused.current;
    wasFocused.current = true;
    if (reduced) {
      value.set(safeTarget);
    } else {
      if (entering) value.set(0);
      value.set(withTiming(safeTarget, {
        duration: entering ? motion.goalRingReveal : motion.progress,
        easing: Easing.out(Easing.cubic),
      }));
    }
    return () => cancelAnimation(value);
  }, [focused, reduced, safeTarget, value]);

  return value;
}

function ProgressArc({ radius, strokeWidth, fraction, gradientId }: {
  radius: number; strokeWidth: number; fraction: number; gradientId: string;
}) {
  const circumference = 2 * Math.PI * radius;
  const progress = useRingSweep(fraction);
  const animatedProps = useAnimatedProps(() => {
    const value = progress.get();
    return {
      strokeDashoffset: circumference * (1 - value),
      // A rounded cap must not imply progress at exactly 0%.
      opacity: value > 0 ? 1 : 0,
    };
  });
  const tipProps = useAnimatedProps(() => {
    const value = progress.get();
    const angle = value * Math.PI * 2 - Math.PI / 2;
    return {
      cx: CENTER + radius * Math.cos(angle),
      cy: CENTER + radius * Math.sin(angle),
      opacity: value > 0 && value < 0.999 ? 1 : 0,
    };
  });

  return <>
    <AnimatedCircle cx={CENTER} cy={CENTER} r={radius} fill="none"
      stroke={`url(#${gradientId})`} strokeWidth={strokeWidth} strokeLinecap="round"
      strokeDasharray={[circumference, circumference]}
      transform={`rotate(-90 ${CENTER} ${CENTER})`} animatedProps={animatedProps} />
    {/* A small glint follows the measured endpoint, rather than a fake extra ring. */}
    <AnimatedCircle cx={CENTER} cy={CENTER - radius} r={strokeWidth / 5}
      fill={colors.surface} animatedProps={tipProps} />
  </>;
}

// Decorative chart only: parent components expose each actual goal and
// percentage to assistive technology. There is no invented combined score.
export function GoalRings({ rings }: { rings: readonly GoalRing[] }) {
  const { width, fontScale } = useWindowDimensions();
  const [availableWidth, setAvailableWidth] = useState(0);
  const gradientPrefix = "goal-ring-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const shown = rings.slice(0, 3);
  const single = shown.length === 1 ? shown[0] : undefined;
  const strokeWidth = single ? SINGLE_STROKE : MULTI_STROKE;

  // Explicit width and height avoid a tall blank chart on iOS when
  // maxWidth and aspectRatio compete with a 100% width.
  const dialSize = Math.min(MAX_DIAL, availableWidth || Math.max(0, width - spacing.md * 6));
  const outsideLabel = !!single && (fontScale >= 2 || dialSize < 144);
  const smallLabel = fontScale >= layout.largeFontScale || dialSize < 180;
  const centerBackground = single?.achieved ? colors.achievedDeep : colors.primaryDeep;
  const entrance = useRingSweep(1);
  const animatedStyle = useAnimatedStyle(() => {
    const value = entrance.get();
    const scale = value < 0.8 ? 0.94 + value * 0.1 : 1.02 - (value - 0.8) * 0.1;
    return { opacity: 0.8 + value * 0.2, transform: [{ scale }] };
  });

  return <View style={styles.container} onLayout={event => setAvailableWidth(event.nativeEvent.layout.width)}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    <Animated.View style={[styles.dial, { width: dialSize, height: dialSize }, animatedStyle]}>
      <Svg width={dialSize} height={dialSize} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Defs>
          {shown.map((ring, index) => <LinearGradient key={ring.id} id={`${gradientPrefix}-${index}`}
            x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={ring.achieved ? colors.achievedDeep : ring.color} />
            <Stop offset="100%" stopColor={ring.achieved ? colors.achieved :
              ring.color === colors.primaryDeep ? colors.primary : colors.primaryDeep} />
          </LinearGradient>)}
        </Defs>
        <Circle cx={CENTER} cy={CENTER} r={93} fill="none" stroke={colors.lake} strokeWidth={1.5} />
        {single && !outsideLabel && <Circle cx={CENTER} cy={CENTER}
          r={OUTER_RADIUS - strokeWidth / 2 - spacing.sm} fill={centerBackground} />}
        {shown.map((ring, index) => {
          const radius = OUTER_RADIUS - index * (strokeWidth + RING_GAP);
          return <Circle key={ring.id} cx={CENTER} cy={CENTER} r={radius}
            fill="none" stroke={colors.border} strokeWidth={strokeWidth} />;
        })}
        {shown.map((ring, index) => ring.fraction === null ? null :
          <ProgressArc key={ring.id} radius={OUTER_RADIUS - index * (strokeWidth + RING_GAP)}
            strokeWidth={strokeWidth} fraction={ring.fraction} gradientId={`${gradientPrefix}-${index}`} />)}
      </Svg>
      {single && !outsideLabel && <View style={styles.center} pointerEvents="none">
        <Text style={[styles.percent, smallLabel && styles.compactPercent]}>
          {single.percent === null ? "—" : `${single.percent}%`}
        </Text>
        {!smallLabel && <Text style={styles.centerLabel}>
          {single.achieved ? "Goal reached" : "Goal progress"}
        </Text>}
      </View>}
    </Animated.View>
    {single && outsideLabel && <Text style={[textStyles.metric, { color: single.color }]}>
      {single.percent === null ? "Progress unavailable" : `${single.percent}% of goal`}
    </Text>}
    {single?.achieved && (outsideLabel || smallLabel) && <Text style={styles.reached}>Goal reached</Text>}
  </View>;
}

const styles = StyleSheet.create({
  container: { alignItems: "center", width: "100%", gap: spacing.xs },
  dial: { alignSelf: "center" },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  percent: { ...textStyles.metric, color: colors.surface, fontSize: typography.title + spacing.sm,
    lineHeight: textStyles.page.lineHeight + spacing.sm, textAlign: "center" },
  compactPercent: { fontSize: typography.heading, lineHeight: textStyles.metric.lineHeight },
  centerLabel: { ...textStyles.eyebrow, letterSpacing: 0, color: colors.lake, textAlign: "center" },
  reached: { ...textStyles.label, color: colors.achievedDeep, textAlign: "center" },
});
