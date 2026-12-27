import { useEffect, useEffectEvent, useState } from 'react';
import { Animated, Easing, Modal, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PulsePressable } from './PulsePressable';
import { useReducedMotion } from './Motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from './ActionButton';
import { colors, layout, spacing, textStyles, typography } from '@/theme';
import { shadow } from '@/surfaces';

const useNativeDriver = Platform.OS !== 'web';

type Props = { onComplete: () => void };

export function WelcomeAnimation() {
  return useReducedMotion() ? null : <WelcomeReplay />;
}

function WelcomeReplay() {
  const [playing, setPlaying] = useState(false);
  const insets = useSafeAreaInsets();
  return <>
    <PulsePressable onPress={() => setPlaying(true)} style={styles.replay}>
      <Text numberOfLines={1} style={styles.replayText}>Play welcome animation</Text>
    </PulsePressable>
    {playing && <Modal onRequestClose={() => setPlaying(false)}>
      <View accessibilityViewIsModal style={{ flex: 1, paddingBottom: insets.bottom + spacing.md, paddingHorizontal: spacing.md }}>
        <View aria-hidden style={styles.stage}><DoorOpeningIntro onComplete={() => setPlaying(false)} /></View>
        <ActionButton label="Skip animation" secondary onPress={() => setPlaying(false)} />
      </View>
    </Modal>}
  </>;
}

function DoorOpeningIntro({ onComplete }: Props) {
  const { width, height } = useWindowDimensions();
  const doorWidth = Math.min(width * 0.76, 355);
  const doorHeight = Math.min(height * 0.74, 660);
  const [{ keyIn, keyTurn, keyOut, handleDown, open, backdrop, endFade }] = useState(() => ({
    keyIn: new Animated.Value(0), keyTurn: new Animated.Value(0), keyOut: new Animated.Value(1),
    handleDown: new Animated.Value(0), open: new Animated.Value(0), backdrop: new Animated.Value(1), endFade: new Animated.Value(1),
  }));
  const complete = useEffectEvent(onComplete);

  useEffect(() => {
    const sequence = Animated.sequence([
      Animated.timing(keyIn, {
        toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver,
      }),
      Animated.timing(keyTurn, {
        toValue: 1, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver,
      }),
      Animated.timing(handleDown, {
        toValue: 1, duration: 230, easing: Easing.inOut(Easing.quad), useNativeDriver,
      }),
      Animated.parallel([
        Animated.timing(keyOut, { toValue: 0, duration: 230, useNativeDriver }),
        Animated.timing(open, {
          toValue: 1, duration: 1000,
          easing: Easing.bezier(0.25, 0.1, 0.12, 1), useNativeDriver,
        }),
        Animated.timing(backdrop, {
          toValue: 0, duration: 950, easing: Easing.in(Easing.cubic), useNativeDriver,
        }),
      ]),
      Animated.timing(endFade, { toValue: 0, duration: 200, useNativeDriver }),
    ]);
    sequence.start(({ finished }) => { if (finished) complete(); });
    return () => sequence.stop();
  }, [keyIn, keyTurn, keyOut, handleDown, open, backdrop, endFade]);

  const doorY = open.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-86deg'] });
  const handleRotation = handleDown.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '23deg'] });
  const keyX = keyIn.interpolate({ inputRange: [0, 1], outputRange: [120, 0] });
  const keyRotation = keyTurn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '85deg'] });
  const frameFade = open.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.85, 0] });

  return (
    <Animated.View pointerEvents="auto" style={[styles.overlay, { opacity: endFade }]}>
      <Animated.View style={[styles.backdrop, { opacity: backdrop }]} />
      <Animated.Text style={[styles.wordmark, { opacity: backdrop }]}>KEYS2FITNESS</Animated.Text>

      <View style={{ width: doorWidth, height: doorHeight }}>
        <Animated.View style={[styles.frame, { opacity: frameFade }]} pointerEvents="none" />
        <Animated.View
          style={[
            styles.door,
            {
              transform: [
                { perspective: 1100 },
                { translateX: -doorWidth / 2 },
                { rotateY: doorY },
                { translateX: doorWidth / 2 },
              ],
            },
          ]}
        >
          <View style={styles.leftSheen} />
          <View style={styles.rightShadow} />
          <View style={[styles.panel, styles.topPanel]}><View style={styles.panelInset} /></View>
          <View style={[styles.panel, styles.bottomPanel]}><View style={styles.panelInset} /></View>

          <Animated.View style={[styles.handleAssembly, { transform: [{ rotate: handleRotation }] }]}>
            <View style={styles.handlePlate} />
            <View style={styles.handleStem} />
            <View style={styles.handleLever} />
            <View style={styles.handleGloss} />
          </Animated.View>

          <View style={styles.lockPlate}>
            <View style={styles.keyholeTop} />
            <View style={styles.keyholeBase} />
          </View>

          <Animated.View
            style={[
              styles.key,
              { opacity: keyOut, transform: [{ translateX: keyX }, { rotate: keyRotation }] },
            ]}
          >
            <View style={styles.keyHead}><View style={styles.keyHeadHole} /></View>
            <View style={styles.keyShaft} />
            <View style={styles.keyNotchOne} />
            <View style={styles.keyNotchTwo} />
          </Animated.View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  replay: { justifyContent: 'center', alignItems: 'center', minHeight: layout.minTouchTarget, padding: spacing.sm },
  replayText: { ...textStyles.meta, textDecorationLine: 'underline' },
  stage: { flex: 1, overflow: 'hidden' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.backgroundMiddle },
  wordmark: {
    position: "absolute",
    fontSize: typography.title,
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: 2,
    color: colors.primaryDeep,
    textAlign: "center",
  },
  frame: {
    position: 'absolute', top: -12, left: -12, right: -12, bottom: -12,
    borderWidth: 12, borderColor: colors.background,
    borderRightColor: colors.border, borderBottomColor: colors.border,
  },
  door: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.primaryDark,
    backfaceVisibility: 'hidden',
    ...shadow,
  },
  leftSheen: {
    position: 'absolute', left: 5, top: 0, bottom: 0, width: 9,
    backgroundColor: colors.surface, opacity: 0.14,
  },
  rightShadow: {
    position: 'absolute', right: 0, top: 0, bottom: 0, width: 12,
    backgroundColor: colors.text, opacity: 0.22,
  },
  topPanel: { top: '8%', height: '47%' },
  bottomPanel: { top: '64%', height: '28%' },
  panel: {
    position: 'absolute', left: '16%', right: '16%',
    borderWidth: 6, borderColor: colors.primaryDeep,
    borderRightColor: colors.lake, borderBottomColor: colors.lake,
    backgroundColor: colors.primaryDark, padding: spacing.xs,
  },
  panelInset: {
    flex: 1, backgroundColor: colors.lakeDeep,
    borderWidth: 2, borderColor: colors.primaryDeep,
    borderRightColor: colors.backgroundMiddle, borderBottomColor: colors.backgroundMiddle,
  },
  handleAssembly: {
    position: 'absolute', top: '55%', right: 4, width: 88, height: 40,
    justifyContent: 'center',
  },
  handlePlate: {
    position: 'absolute', right: 11, top: 5, width: 29, height: 30,
    borderRadius: 5, borderWidth: 2, borderColor: colors.controlBorder, backgroundColor: colors.background,
  },
  handleStem: {
    position: 'absolute', right: 33, top: 16, width: 17, height: 9,
    backgroundColor: colors.border, borderRadius: 3,
  },
  handleLever: {
    position: 'absolute', right: 37, top: 15, width: 47, height: 11,
    borderRadius: 4, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.controlBorder,
  },
  handleGloss: {
    position: 'absolute', right: 43, top: 16, width: 37, height: 2,
    borderRadius: 2, backgroundColor: colors.surface, opacity: 0.9,
  },
  lockPlate: {
    position: 'absolute', right: 16, top: '65%', width: 19, height: 25,
    backgroundColor: colors.border, borderWidth: 2, borderColor: colors.controlBorder,
    borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  keyholeTop: { height: 7, width: 7, borderRadius: 4, backgroundColor: colors.text },
  keyholeBase: { height: 9, width: 4, marginTop: -1, backgroundColor: colors.text },
  key: {
    position: 'absolute', right: 25, top: '65%', marginTop: 6,
    width: 112, height: 26,
  },
  keyHead: {
    position: 'absolute', top: 0, left: 0, height: 26, width: 29,
    borderRadius: 9, backgroundColor: colors.text, borderWidth: 2, borderColor: colors.textMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  keyHeadHole: { height: 12, width: 12, borderRadius: 6, backgroundColor: colors.primary },
  keyShaft: {
    position: 'absolute', top: 10, left: 26, width: 84, height: 7,
    backgroundColor: colors.text, borderRadius: 2,
  },
  keyNotchOne: {
    position: 'absolute', top: 14, left: 77, width: 7, height: 10,
    backgroundColor: colors.text,
  },
  keyNotchTwo: {
    position: 'absolute', top: 14, left: 92, width: 8, height: 7,
    backgroundColor: colors.text,
  },
});
