import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { useAccountId } from "@/hooks/useAccountId";
import { loadShortcuts, publishShortcuts, shortcutKey } from "./homeShortcuts";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { quickActions, restoreShortcuts, type NavigationRole, type QuickAction } from "./quickActions";

const Preferences = createContext<{
  role: NavigationRole; selected: QuickAction[]; busy: boolean; error: string; toggle: (id: QuickAction) => void;
} | null>(null);

export function QuickActionProvider({ role, children }: PropsWithChildren<{ role: NavigationRole }>) {
  const uid = useAccountId();
  const key = shortcutKey(role, uid);
  const [saved, setSaved] = useState<{ key: string; ids: QuickAction[]; writing?: boolean; error?: string }>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    loadShortcuts(key, role).then(ids => {
      if (active) setSaved({ key, ids });
    }).catch(() => {
      if (!active) return;
      setSaved({ key, ids: restoreShortcuts(role, null), error: "Could not load shortcuts. Showing defaults." });
    });
    return () => { active = false; };
  }, [key, role]);

  const current = saved?.key === key ? saved : undefined;
  const ids = current?.ids;
  useEffect(() => {
    if (!ids && uid !== null) return;
    publishShortcuts(role, ids ?? [])?.catch(() => console.warn("Could not update home screen shortcuts."));
  }, [role, ids, uid]);
  const selected = current?.ids ?? restoreShortcuts(role, null);
  const busy = !current || !!current.writing;
  async function toggle(id: QuickAction) {
    if (!key || busy) return;
    const ids = selected.includes(id) ? selected.filter(other => other !== id) : [...selected, id];
    if (!ids.length) return;
    setSaved({ key, ids: selected, writing: true });
    try {
      await AsyncStorage.setItem(key, JSON.stringify(ids));
      setSaved(previous => previous?.key === key ? { key, ids } : previous);
    } catch {
      setSaved(previous => previous?.key === key ? { key, ids: selected, error: "Could not save this change. Try again." } : previous);
    }
  }
  return <Preferences.Provider value={{ role, selected, busy, error: current?.error ?? "", toggle }}>{children}</Preferences.Provider>;
}

export function useQuickActions() {
  const preferences = useContext(Preferences);
  if (!preferences) throw new Error("Quick actions require a tab layout.");
  return preferences;
}

export function QuickActionPreferences() {
  const { role, selected, busy, error, toggle } = useQuickActions();
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={textStyles.section}>Quick actions</Text>
    <Text style={textStyles.meta}>Choose what appears in the + menu. Keep at least one action. Changes save on this device.</Text>
    {quickActions[role].map(({ id, label }) => {
      const checked = selected.includes(id);
      const disabled = busy || (checked && selected.length === 1);
      return <PulsePressable key={id} accessibilityRole="switch" accessibilityLabel={label} aria-checked={checked}
        accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => toggle(id)}
        style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View pointerEvents="none" aria-hidden><Switch accessible={false} disabled={disabled} value={checked}
          trackColor={{ false: colors.border, true: colors.primaryDark }} thumbColor={colors.surface} /></View>
      </PulsePressable>;
    })}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radii.card },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: layout.minTouchTarget, borderRadius: radii.button },
  label: { ...textStyles.label, flex: 1 },
  error: { ...textStyles.body, color: colors.danger },
});
