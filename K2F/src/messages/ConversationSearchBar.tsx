import { useRef, type RefObject } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputInstance } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";

import { colors, layout, radii, spacing, typography } from "@/theme";

type ConversationSearchBarProps = {
  inputRef?: RefObject<TextInputInstance | null>;
  query: string;
  onChangeQuery: (query: string) => void;
  // Clears or closes search, depending on the parent screen's behavior.
  onCancel?: () => void;
  placeholder?: string;
  accessibilityLabel?: string;
  autoFocus?: boolean;
};

export function ConversationSearchBar({
  query,
  onChangeQuery,
  onCancel,
  placeholder = "Search this conversation",
  accessibilityLabel = "Search messages",
  autoFocus = true,
  inputRef: externalRef,
}: ConversationSearchBarProps) {
  const localRef = useRef<TextInputInstance>(null);
  const inputRef = externalRef ?? localRef;

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <SearchIcon size={16} />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={onChangeQuery}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoFocus={autoFocus}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="never"
          accessibilityLabel={accessibilityLabel}
        />
        {query.length > 0 && (
          <PulsePressable
            accessibilityLabel={onCancel ? "Clear conversation search" : "Clear client search"}
            onPress={() => {
              onChangeQuery("");
              inputRef.current?.focus();
            }}
            style={styles.clearButton}
          >
            <Text numberOfLines={1} style={styles.clearText}>Clear</Text>
          </PulsePressable>
        )}
      </View>
      {onCancel && <PulsePressable
        accessibilityLabel="Close search"
        onPress={onCancel}
        style={styles.cancelButton}
      >
        <Text numberOfLines={1} style={styles.cancelText}>Cancel</Text>
      </PulsePressable>}
    </View>
  );
}

// Magnifying glass drawn with views so it needs no icon font.
export function SearchIcon({ size = 18, color = colors.primaryDark }: { size?: number; color?: string }) {
  const ring = size * 0.7;
  const stroke = Math.max(2, Math.round(size / 8));
  return (
    <View style={{ height: size, width: size }} accessible={false}>
      <View
        style={{
          borderColor: color,
          borderRadius: ring / 2,
          borderWidth: stroke,
          height: ring,
          width: ring,
        }}
      />
      <View
        style={{
          backgroundColor: color,
          borderRadius: stroke / 2,
          height: stroke,
          left: ring * 0.75,
          position: "absolute",
          top: ring * 0.9,
          transform: [{ rotate: "45deg" }],
          width: size * 0.4,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  field: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderRadius: radii.button,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: typography.body,
    minHeight: layout.minTouchTarget,
    paddingVertical: spacing.sm,
  },
  clearButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.control,
    minHeight: layout.minTouchTarget,
    justifyContent: "center",
    minWidth: layout.minTouchTarget,
    paddingHorizontal: spacing.xs,
  },
  clearText: {
    color: colors.textMuted,
    fontSize: typography.label,
    fontWeight: "700",
  },
  cancelButton: {
    justifyContent: "center",
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.xs,
  },
  cancelText: {
    color: colors.primaryDark,
    fontSize: typography.label,
    fontWeight: "700",
  },
});
