import { useState } from "react";
import { ActivityIndicator, PixelRatio, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { PulsePressable } from "@/components/PulsePressable";
import { cardSurface } from "@/surfaces";
import { PopCard } from "@/components/Motion";

import { buttonLabel, colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";

const icons = {
  videos: { ios: "play.rectangle", android: "videocam", web: "videocam" },
  messages: { ios: "message", android: "chat", web: "chat" },
  clients: { ios: "person.2", android: "group", web: "group" },
  activity: { ios: "chart.bar", android: "bar_chart", web: "bar_chart" },
  nutrition: { ios: "fork.knife", android: "restaurant", web: "restaurant" },
  calendar: { ios: "calendar", android: "calendar_month", web: "calendar_month" },
  history: { ios: "clock.arrow.circlepath", android: "history", web: "history" },
} as const;

type Tile = {
  id: keyof typeof icons; title: string; summary: string; action: string; onPress: () => void;
  loading?: boolean;
};

export function DashboardGrid({
  role,
  tiles,
}: {
  role: "coach" | "client";
  tiles: Tile[];
}) {
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);

  const [heights, setHeights] = useState<
    Partial<Record<Tile["id"], number>>
  >({});

  const minHeight = Math.max(
    layout.minTouchTarget,
    ...Object.values(heights)
  );

  return (
    <View style={styles.grid}>
      {tiles.map(
        ({ id, title, summary, action, onPress, loading }, index) => (
          // Animate each dashboard card in sequence.
          <PopCard
            key={id}
            index={index}
            disabled={loading}
            style={[
              styles.tileWrapper,
              compact && styles.stacked,
            ]}
          >
            {({ onPressIn, onPressOut }) => (
              <PulsePressable
                card
                testID={`${role}-tile-${id}`}
                accessibilityLabel={action}
                accessibilityHint={`${title}. ${summary}`}
                accessibilityState={{
                  disabled: !!loading,
                  busy: !!loading,
                }}
                disabled={loading}
                onPress={onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                style={[styles.tile, { minHeight }]}
              >
                {/* Preserve the original card height measurement. */}
                <View
                  style={styles.content}
                  onLayout={({ nativeEvent }) => {
                    const height = nativeEvent.layout.height;

                    setHeights((prev) =>
                      PixelRatio.getPixelSizeForLayoutSize(
                        Math.abs((prev[id] ?? 0) - height)
                      ) <= 1
                        ? prev
                        : { ...prev, [id]: height }
                    );
                  }}
                >
                  {/* Preserve the icon and loading indicator. */}
                  <View style={styles.iconCircle}>
                    {loading ? (
                      <ActivityIndicator
                        color={colors.primaryDark}
                      />
                    ) : (
                      <SymbolView
                        name={icons[id]}
                        size={spacing.lg}
                        tintColor={colors.primaryDeep}
                      />
                    )}
                  </View>

                  <Text {...buttonLabel} style={styles.title}>
                    {title}
                  </Text>

                  <Text style={styles.summary}>
                    {summary}
                  </Text>
                </View>
              </PulsePressable>
            )}
          </PopCard>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tileWrapper: {
    flexBasis: "45%",
    flexGrow: 1,
  },

  tile: {
    ...cardSurface,
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stacked: { flexBasis: "100%" },
  content: { padding: spacing.md, alignItems: "flex-start", gap: spacing.xs },
  iconCircle: { width: spacing.xl, height: spacing.xl, borderRadius: radii.control,
    backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center", marginBottom: spacing.xs },
  title: { ...textStyles.label, alignSelf: "stretch" },
  summary: { ...textStyles.meta, alignSelf: "stretch" },
});
