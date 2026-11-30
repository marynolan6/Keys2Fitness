import { router } from "expo-router";
import { BrandedPage } from "@/components/BrandedPage";
import { BackButton } from "@/components/BackButton";

export default function Settings() {
  return <BrandedPage coach title="Account settings">
    <BackButton accessibilityLabel="Back to coach profile" onPress={() => router.navigate("/coach/profile")} />
  </BrandedPage>;
}
