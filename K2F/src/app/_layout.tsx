import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FormExitProvider } from "@/forms/UnsavedChanges";
import { MotionProvider } from "@/components/Motion";
import { KeyboardViewport } from "@/components/KeyboardViewport";
import { HomeShortcuts } from "@/profile/homeShortcuts";

export default function RootLayout() {
  return <MotionProvider><FormExitProvider>
    <StatusBar style="dark" />
    <HomeShortcuts />
    <KeyboardViewport><Stack screenOptions={{ headerShown: false, statusBarStyle: "dark" }} /></KeyboardViewport>
  </FormExitProvider></MotionProvider>;
}
