import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { buttonLabel, colors, layout, radii, textStyles } from "@/theme";

export const policyVersion = "2026-12-24";

export function PolicyLink() {
  return <Link href="/policies" asChild>
    <PulsePressable accessibilityRole="link" style={styles.link}>
      <Text {...buttonLabel} style={styles.label}>Privacy &amp; terms</Text>
    </PulsePressable>
  </Link>;
}

const styles = StyleSheet.create({
  link: { minHeight: layout.minTouchTarget, justifyContent: "center", borderRadius: radii.button },
  label: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline", textAlign: "center" },
});
