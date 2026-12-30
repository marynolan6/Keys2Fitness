import { useCallback, useState, type ReactNode } from "react";
import { useFocusEffect } from "expo-router";
import { Animated, Easing, Keyboard, Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClientAvatar } from "@/components/ClientAvatar";
import { BackButton } from "@/components/BackButton";
import { PulsePressable } from "@/components/PulsePressable";
import { PageTitle } from "@/components/K2FBrand";
import { SearchIcon } from "@/messages/ConversationSearchBar";
import { useReducedMotion } from "@/components/Motion";
import { actionColors, colors, isCompactLayout, layout, motion, pageContent, radii, spacing, textStyles } from "@/theme";

// Outside the scroll view so Back stays above the inbox, search results and newest message.
export function MessagingHeader({
  title,
  backLabel,
  onBack,
  avatar,
  avatarId,
  subtitle,
  onSearchPress,
  isSearchActive,
  children,
}: {
  title: string;
  backLabel: string;
  onBack: () => void;
  avatar?: boolean;
  avatarId?: string;
  subtitle?: string;
  onSearchPress?: () => void;
  isSearchActive?: boolean;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  return <View style={[styles.headerArea, { paddingTop: insets.top + spacing.sm,
    paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md }]}>
    <View style={styles.header}>
      <BackButton accessibilityLabel={backLabel} onPress={() => { Keyboard.dismiss(); onBack(); }} />
      {/* Display the conversation participant's saved profile picture */}
      {avatar && !isCompactLayout(width, fontScale) && (
        <ClientAvatar
          name={title}
          clientId={avatarId}
        />
      )}
      <View style={styles.profileInfo}>
        <PageTitle style={textStyles.section}>{title}</PageTitle>
        {!!subtitle && <Text style={textStyles.meta}>{subtitle}</Text>}
      </View>
      {onSearchPress && (
        <PulsePressable accessibilityLabel="Search conversation" pressColor={isSearchActive ? colors.primaryDeep : undefined}
          accessibilityState={{ expanded: isSearchActive }} onPress={onSearchPress}
          style={[styles.searchButton, isSearchActive && styles.searchButtonActive]}>
          <SearchIcon color={isSearchActive ? colors.surface : colors.primaryDark} />
        </PulsePressable>
      )}
    </View>
    {children}
  </View>;
}

export function NewMessagesDivider() {
  return (
    <View style={styles.dividerContainer}>
      <View style={styles.dividerLine} />

      <Text style={styles.dividerText}>New messages</Text>

      <View style={styles.dividerLine} />
    </View>
  );
}
type TypingIndicatorProps = {
  sender: string;
  isOwnMessage: boolean;
};

export function TypingIndicator({
  sender,
  isOwnMessage,
}: TypingIndicatorProps) {
  const reduced = useReducedMotion();
  const [phase] = useState(() => new Animated.Value(0));

  // Animate typing feedback while the conversation is focused. Stop on blur/unmount
  // and when the system's reduced-motion preference changes.
  useFocusEffect(useCallback(() => {
    phase.setValue(0);
    if (reduced) return;
    const cycle = Animated.loop(Animated.timing(phase, {
      toValue: 1,
      duration: motion.progress * 8,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    }));
    cycle.start();
    return () => {
      cycle.stop();
      phase.setValue(0);
    };
  }, [phase, reduced]));

  return (
    <View accessible accessibilityLabel={`${sender}, typing`}
      style={[styles.typingBubble, isOwnMessage ? styles.ownTypingBubble : styles.otherTypingBubble]}>
      <Text style={[styles.typingSender, isOwnMessage ? styles.ownTypingText : styles.otherTypingText]}>
        {sender}
      </Text>
      <View style={styles.dots}>
        {[0, 1, 2].map(index => {
          const peak = (index + 1) / 4;
          const inputRange = [0, peak - 0.2, peak, peak + 0.2, 1];
          return <Animated.View key={index} style={[styles.dot, {
            backgroundColor: isOwnMessage ? actionColors.primary.ink : colors.primaryDeep,
            opacity: reduced ? 1 : phase.interpolate({ inputRange, outputRange: [0.55, 0.55, 1, 0.55, 0.55] }),
            transform: [{ translateY: reduced ? 0 : phase.interpolate({ inputRange, outputRange: [0, 0, -spacing.xs, 0, 0] }) }],
          }]} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerArea: { width: "100%", maxWidth: pageContent.maxWidth, alignSelf: "center", gap: spacing.sm, paddingBottom: spacing.sm,
    backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: layout.minTouchTarget / 2,
    height: layout.minTouchTarget,
    justifyContent: "center",
    width: layout.minTouchTarget,
  },
  searchButtonActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  dividerContainer: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  dividerLine: {
    backgroundColor: colors.border,
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...textStyles.meta,
    color: colors.primaryDeep,
    fontWeight: "700",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.button,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    flexShrink: 1,
    textAlign: "center",
  },
  typingBubble: {
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: spacing.md,
    maxWidth: "90%",
    padding: spacing.md,
    gap: spacing.sm,
  },
  ownTypingBubble: {
    alignSelf: "flex-end",
    backgroundColor: actionColors.primary.fill,
    borderColor: actionColors.primary.fill,
    borderBottomRightRadius: radii.control,
  },
  otherTypingBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderBottomLeftRadius: radii.control,
  },
  typingSender: textStyles.label,
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: spacing.md,
  },
  dot: { width: spacing.sm, height: spacing.sm, borderRadius: spacing.sm / 2 },
  ownTypingText: { color: actionColors.primary.ink },
  otherTypingText: { color: colors.text },
});
