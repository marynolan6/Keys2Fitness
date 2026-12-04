import { Stack } from "expo-router";
import { Platform } from "react-native";

// Give native Back a destination on a cold link. The web uses browser history.
export const unstable_settings = { anchor: Platform.OS === "web" ? undefined : "index" };

export default function ProgressLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
