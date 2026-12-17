import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FormExitProvider } from "@/forms/UnsavedChanges";
import { MotionProvider } from "@/components/Motion";

export default function RootLayout() {
  return <MotionProvider><FormExitProvider>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, statusBarStyle: "dark" }} />
  </FormExitProvider></MotionProvider>;
}
