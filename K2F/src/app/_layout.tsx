import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FormExitProvider } from "@/forms/UnsavedChanges";

export default function RootLayout() {
  return <FormExitProvider><StatusBar style="dark" /><Stack screenOptions={{ headerShown: false, statusBarStyle: "dark" }} /></FormExitProvider>;
}
