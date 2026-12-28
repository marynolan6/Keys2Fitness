import type { ReactNode } from "react";
import { Keyboard, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClientAvatar } from "@/components/ClientAvatar";
import { BackButton } from "@/components/BackButton";
import { PulsePressable } from "@/components/PulsePressable";
import { PageTitle } from "@/components/K2FBrand";
import { SearchIcon } from "@/messages/ConversationSearchBar";
import { colors, isCompactLayout, layout, pageContent, spacing, textStyles, typography } from "@/theme";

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
  return (
    <View
      style={[
        styles.typingBubble,
        isOwnMessage
          ? styles.ownTypingBubble
          : styles.otherTypingBubble,
      ]}
    >
      <Text
        style={[
          styles.typingSender,
          isOwnMessage
            ? styles.ownTypingText
            : styles.otherTypingText,
        ]}
      >
        {sender}
      </Text>

      <Text
        style={[
          styles.dots,
          isOwnMessage
            ? styles.ownTypingText
            : styles.otherTypingText,
        ]}
      >
        •••
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerArea: { width: "100%", maxWidth: pageContent.maxWidth, alignSelf: "center", gap: spacing.sm, paddingBottom: spacing.sm,
    backgroundColor: colors.background, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  profileInfo: {
    flex: 1,
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: layout.minTouchTarget / 2,
    height: layout.minTouchTarget,
    justifyContent: "center",
    width: layout.minTouchTarget,
  },
  searchButtonActive: {
    backgroundColor: colors.primaryDark,
  },
  dividerContainer: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  dividerLine: {
    backgroundColor: colors.textMuted,
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: colors.textMuted,
    fontSize: typography.label,
    fontWeight: "700",
  },
  typingBubble: {
  borderRadius: 20,
  marginBottom: spacing.md,
  padding: spacing.md,
},

ownTypingBubble: {
  alignSelf: "flex-end",
  backgroundColor: colors.primaryDark,
},

otherTypingBubble: {
  alignSelf: "flex-start",
  backgroundColor: colors.surface,
},

typingSender: {
  fontSize: typography.label,
  fontWeight: "700",
  marginBottom: spacing.xs,
},

dots: {
  fontSize: typography.body,
  letterSpacing: 3,
},

ownTypingText: {
  color: colors.surface,
},

otherTypingText: {
  color: colors.text,
},
});
