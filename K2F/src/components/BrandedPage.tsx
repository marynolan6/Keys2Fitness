import type { PropsWithChildren } from "react";
import { useNavigation } from "expo-router";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { K2FBrand, PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { layout, spacing } from "@/theme";

export function BrandedPage({ title, coach = false, underNativeHeader = false, back, children }: PropsWithChildren<{
  title: string; coach?: boolean; underNativeHeader?: boolean; back?: { label: string; onPress: () => void };
}>) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const showBack = back && !(underNativeHeader && navigation.getState()?.index);
  return <ThemedBackground>
    <TabScrollView contentContainerStyle={[styles.content, { paddingTop: (underNativeHeader ? 0 : insets.top) + spacing.md }]}>
      {showBack ? <SectionMasthead coach={coach} backLabel={back.label} onBack={back.onPress} /> : <K2FBrand coach={coach} />}
      <PageTitle>{title}</PageTitle>
      {children}
    </TabScrollView>
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", padding: spacing.lg, gap: spacing.md },
});
