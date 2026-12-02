import type { PropsWithChildren } from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { layout, spacing } from "@/theme";

export function BrandedPage({ title, coach = false, underNativeHeader = false, children }: PropsWithChildren<{
  title: string; coach?: boolean; underNativeHeader?: boolean;
}>) {
  const insets = useSafeAreaInsets();
  return <ThemedBackground>
    <TabScrollView contentContainerStyle={[styles.content, { paddingTop: (underNativeHeader ? 0 : insets.top) + spacing.md }]}>
      <K2FBrand coach={coach} />
      <PageTitle>{title}</PageTitle>
      {children}
    </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
});
