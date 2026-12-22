import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { useContext, type ComponentProps } from "react";
import { ScrollView } from "react-native";
import { useKeyboardOpen } from "@/components/KeyboardViewport";
import { spacing } from "@/theme";

// Pad only the end of the content, so the viewport extends behind the floating bar.
export function TabScrollView({ bottomSpacing = spacing.md, contentContainerStyle, ...props }: ComponentProps<typeof ScrollView> & { bottomSpacing?: number }) {
  const barHeight = useContext(BottomTabBarHeightContext);
  const typing = useKeyboardOpen();
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets {...props} contentContainerStyle={[contentContainerStyle,
    barHeight !== undefined && { paddingBottom: (typing ? 0 : barHeight) + bottomSpacing }]} />;
}
