import { StyleSheet, Text, View } from "react-native";
import { PopCard } from "@/components/Motion";
import { PulsePressable } from "@/components/PulsePressable";
import {
  colors,
  radii,
  spacing,
  textStyles,
  layout,
} from "@/theme";

type DashboardHeroProps = {
  label: string;
  title: string;
  description: string;
  detail?: string;
  actionLabel: string;
  onPress: () => void;
};

// Shared featured dashboard card for both clients and coaches.
export function DashboardHero({
  label,
  title,
  description,
  detail,
  actionLabel,
  onPress,
}: DashboardHeroProps) {
  return (
    <PopCard index={0}>
      {({ onPressIn, onPressOut }) => (
        <View style={styles.container}>

          {/* Decorative background accents. */}
          <View
            pointerEvents="none"
            aria-hidden
            style={styles.outerCircle}
          />

          <View
            pointerEvents="none"
            aria-hidden
            style={styles.innerCircle}
          />

          {/* Featured section label. */}
          <Text style={styles.label}>{label}</Text>

          {/* Main headline. */}
          <Text
            accessibilityRole="header"
            style={styles.title}
          >
            {title}
          </Text>

          <Text style={styles.description}>
            {description}
          </Text>

          {/* Optional supporting information. */}
          {detail && (
            <Text style={styles.detail}>{detail}</Text>
          )}

          {/* White action button using the existing press animation. */}
          <PulsePressable
            style={styles.button}
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityLabel={actionLabel}
          >
            <Text style={styles.buttonText}>
              {actionLabel}
            </Text>
          </PulsePressable>
        </View>
      )}
    </PopCard>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primaryDeep,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    overflow: "hidden",
  },

  label: {
    ...textStyles.eyebrow,
    color: colors.lake,
  },

  title: {
    ...textStyles.page,
    color: colors.surface,
    fontWeight: "800",
  },

  description: {
    ...textStyles.body,
    color: colors.surfaceMuted,
  },

  detail: {
    ...textStyles.meta,
    color: colors.lake,
  },

  button: {
    backgroundColor: colors.surface,
    borderRadius: radii.button,
    minHeight: layout.minTouchTarget,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.sm,
  },

  buttonText: {
    ...textStyles.label,
    color: colors.primaryDeep,
    textAlign: "center",
    fontWeight: "700",
  },

  // Decorative circles using existing theme colors.
  outerCircle: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 24,
    borderColor: colors.primary,
    opacity: 0.35,
    top: -100,
    right: -85,
  },

  innerCircle: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 16,
    borderColor: colors.lake,
    opacity: 0.12,
    top: -60,
    right: -45,
  },
});