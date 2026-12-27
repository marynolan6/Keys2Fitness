import { router } from "expo-router";
import { BrandedPage } from "@/components/BrandedPage";
import { QuickActionPreferences } from "@/profile/QuickActionPreferences";

export default function Preferences() {
  return <BrandedPage coach title="Preferences" back={{ label: "Back to coach profile", onPress: () => router.navigate("/coach/profile") }}>
    <QuickActionPreferences />
  </BrandedPage>;
}
