import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { spacing, textStyles } from "@/theme";
import { ActionButton } from "./ActionButton";
import { AuthFormScreen, authFormStyles } from "./AuthFormScreen";
import { WelcomeAnimation } from "./DoorOpeningIntro";
import { PageTitle } from "./K2FBrand";
import { PolicyLink } from "./PolicyLink";

export function DemoLogin() {
  const router = useRouter();
  return <AuthFormScreen>
    <Text style={textStyles.eyebrow}>DEMO MODE</Text>
    <PageTitle style={authFormStyles.title}>Choose your role</PageTitle>
    <Text style={authFormStyles.subtitle}>Explore with sample data. Both roles share this device. No account needed.</Text>
    <View style={{ gap: spacing.sm }}>
      <ActionButton label="Coach login" onPress={() => router.replace("/coach")} />
      <ActionButton label="Client login" secondary onPress={() => router.replace("/client/home")} />
    </View>
    <WelcomeAnimation />
    <PolicyLink />
  </AuthFormScreen>;
}
