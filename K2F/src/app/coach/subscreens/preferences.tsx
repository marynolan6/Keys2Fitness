import { router } from "expo-router";
import { BrandedPage } from "@/components/BrandedPage";
import { BackButton } from "@/components/BackButton";

export default function Preferences() {
  return <BrandedPage coach title="Preferences">
    <BackButton accessibilityLabel="Back to coach profile" onPress={() => router.navigate("/coach/profile")} />
  </BrandedPage>;
}
