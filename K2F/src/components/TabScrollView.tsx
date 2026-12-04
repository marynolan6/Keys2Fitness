import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { useContext, type ComponentProps } from "react";
import { ScrollView } from "react-native";
import { spacing } from "@/theme";

// Pad only the end of the content, so the viewport extends behind the floating bar.
export function TabScrollView({ bottomSpacing = spacing.md, contentContainerStyle, ...props }: ComponentProps<typeof ScrollView> & { bottomSpacing?: number }) {
  const barHeight = useContext(BottomTabBarHeightContext);
  return <ScrollView {...props} contentContainerStyle={[contentContainerStyle,
    barHeight !== undefined && { paddingBottom: barHeight + bottomSpacing }]} />;
}
