import { Platform } from "react-native";
import { colors, radii, shadows, spacing } from "@/theme";

// Android 7 and 8 ignore outset box shadows. Never layer elevation over a box shadow.
export const shadow = Platform.OS === "android" && Platform.Version < 28
  ? { elevation: shadows.legacyElevation } : { boxShadow: shadows.card };

export const cardSurface = { ...shadow, backgroundColor: colors.surface, borderRadius: radii.card };
export const card = { ...cardSurface, padding: spacing.md };
export const featuredCard = {
  ...card, borderLeftColor: colors.primaryDark, borderLeftWidth: spacing.xs, paddingLeft: spacing.md - spacing.xs,
};
