import { Stack } from "expo-router";
import { accounts } from "@/lib/firebase";

export default function RootLayout() {
  return <Stack>
    <Stack.Screen name="login" options={{ headerShown: false }} />
    <Stack.Screen name="signup" options={{ headerShown: !!accounts, title: "Create account", headerBackButtonDisplayMode: "minimal" }} />
  </Stack>;
}
