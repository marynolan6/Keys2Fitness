import { router } from "expo-router";
import { Text } from "react-native";
import { BrandedPage } from "@/components/BrandedPage";
import { PolicyLink } from "@/components/PolicyLink";
import { textStyles } from "@/theme";

export default function Settings() {
  return <BrandedPage coach title="Account settings" back={{ label: "Back to coach profile", onPress: () => router.navigate("/coach/profile") }}>
    <Text style={textStyles.body}>For account changes or deletion, contact the person who provided your test build. Switching roles does not erase local records.</Text>
    <PolicyLink />
  </BrandedPage>;
}
