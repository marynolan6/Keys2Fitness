import { router } from "expo-router";
import { BrandedPage } from "@/components/BrandedPage";

export default function Settings() {
  return <BrandedPage coach title="Account settings" back={{ label: "Back to coach profile", onPress: () => router.navigate("/coach/profile") }} />;
}
