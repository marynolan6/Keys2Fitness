import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule, type NativeModule } from "expo";
import { router, usePathname } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { Keyboard, Platform } from "react-native";
import { useGuardedNavigation } from "@/forms/UnsavedChanges";
import { accounts } from "@/lib/firebase";
import { launchQuickAction } from "./launchQuickAction";
import { restoreShortcuts, selectedActions, shortcutRequest, type NavigationRole, type QuickAction } from "./quickActions";

declare class Launcher extends NativeModule<{ onShortcut: () => void }> {
  takePending(): Promise<string | null>;
  setItems(items: { id: string; title: string; icon: string }[]): Promise<void>;
}

// Expo Go and web use the in-app menu only.
const launcher = requireOptionalNativeModule<Launcher>("K2FShortcuts");

export function shortcutKey(role: NavigationRole, uid?: string | null) {
  return accounts && !uid ? null : `k2f.shortcuts.${role}.${uid ?? "demo"}`;
}

export async function loadShortcuts(key: string, role: NavigationRole) {
  const raw = await AsyncStorage.getItem(key);
  return restoreShortcuts(role, raw && JSON.parse(raw));
}

export function publishShortcuts(role: NavigationRole, selected: QuickAction[]) {
  const platform = Platform.OS === "ios" ? "ios" : "android";
  return launcher?.setItems(selectedActions(role, selected).map(({ id, label, icon }) => ({ id, title: label, icon: icon[platform] })));
}

export function HomeShortcuts() {
  const pathname = usePathname();
  const leave = useGuardedNavigation();
  const [pending, setPending] = useState<ReturnType<typeof shortcutRequest>>(null);

  useEffect(() => {
    if (!launcher) return;
    const receive = () => launcher.takePending().then(id => {
      if (id) setPending(shortcutRequest(id));
    }).catch(() => console.warn("Could not read the home screen shortcut."));
    const subscription = launcher.addListener("onShortcut", receive);
    void receive();
    return () => subscription.remove();
  }, []);

  const open = useEffectEvent((id: QuickAction) => {
    Keyboard.dismiss();
    leave(() => launchQuickAction(id));
  });
  useEffect(() => {
    if (!pending || pathname === "/") return;
    const { role, id } = pending;
    // Demo login only selects a role. Account builds wait for the normal sign-in and role lookup.
    if (pathname.startsWith("/auth/")) {
      if (!accounts && pathname === "/auth/login") router.replace(role === "client" ? "/client/home" : "/coach");
      return;
    }
    let active = true;
    const key = shortcutKey(role, accounts?.auth.currentUser?.uid);
    async function dispatch() {
      try {
        if (!key || !pathname.startsWith(`/${role}`)) return;
        const ids = await loadShortcuts(key, role);
        if (active && ids.includes(id) && shortcutKey(role, accounts?.auth.currentUser?.uid) === key) open(id);
      } catch { console.warn("Could not open the home screen shortcut."); }
      finally { if (active) setPending(null); }
    }
    void dispatch();
    return () => { active = false; };
  }, [pending, pathname]);
  return null;
}
