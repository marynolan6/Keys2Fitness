import { router, usePathname } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState, type ReactNode } from "react";
import { Alert, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGuardedNavigation } from "@/forms/UnsavedChanges";
import { useDisclosureMotion } from "@/hooks/useDisclosureMotion";
import { colors, isCompactLayout, layout, navigation, radii, spacing, typography } from "@/theme";
import { canPreviewWorkout, resolveClientWorkout } from "@/workouts/workoutAssignmentLookup";
import { workoutLibrary } from "@/workouts/workoutLibraryStore";
import { loadActiveWorkoutSession } from "@/workouts/workoutSession";

export type NavigationRole = "client" | "coach";
type DismissMenu = (next?: () => void) => void;
export type OpenMenu = { dismiss: DismissMenu; progress: Animated.Value };

const clientItems = [
  { label: "Home", path: "/client/home", icon: { ios: "house", android: "home", web: "home" } },
  { label: "Workout", path: "/client/home/workout", icon: { ios: "dumbbell", android: "fitness_center", web: "fitness_center" } },
  { label: "Workout calendar", path: "/client/home/calendar", icon: { ios: "calendar", android: "calendar_month", web: "calendar_month" } },
  { label: "Workout history", path: "/client/history", icon: { ios: "clock.arrow.circlepath", android: "history", web: "history" } },
  { label: "Nutrition", path: "/client/home/nutrition", icon: { ios: "fork.knife", android: "restaurant", web: "restaurant" } },
  { label: "Messages", path: "/client/messages", icon: { ios: "message", android: "chat", web: "chat" } },
  { label: "Progress", path: "/client/progress", icon: { ios: "chart.bar", android: "bar_chart", web: "bar_chart" } },
  { label: "Profile", path: "/client/profile", icon: { ios: "person", android: "person", web: "person" } },
] as const;

const coachItems = [
  { label: "Home", path: "/coach", icon: { ios: "house", android: "home", web: "home" } },
  { label: "Workout Library", path: "/coach/workouts", icon: { ios: "dumbbell", android: "fitness_center", web: "fitness_center" } },
  { label: "Workout calendar", path: "/coach/workouts/calendar", icon: { ios: "calendar", android: "calendar_month", web: "calendar_month" } },
  { label: "Check-ins", path: "/coach-checkins", icon: { ios: "checkmark.circle", android: "task_alt", web: "task_alt" } },
  // K2F-265: client videos waiting for the coach's feedback
  { label: "Video reviews", path: "/coach-videos", icon: { ios: "video", android: "videocam", web: "videocam" } },
  { label: "Messages", path: "/coach/messages", icon: { ios: "message", android: "chat", web: "chat" } },
  { label: "Profile", path: "/coach/profile", icon: { ios: "person", android: "person", web: "person" } },
  { label: "Preferences", path: "/coach/subscreens/preferences", icon: { ios: "slider.horizontal.3", android: "tune", web: "tune" } },
  { label: "Account settings", path: "/coach/subscreens/settings", icon: { ios: "gearshape", android: "settings", web: "settings" } },
] as const;

async function openWorkout() {
  try {
    await workoutLibrary.load();
    const library = workoutLibrary.getState();
    if (library.status !== "ready") throw new Error("Workout library unavailable");
    const clientId = library.data.previewClientId;
    const active = await loadActiveWorkoutSession((id) => canPreviewWorkout(library.data, id, clientId));
    const workoutId = active?.workoutId ?? resolveClientWorkout(library.data, clientId)?.id;
    if (workoutId) router.navigate({ pathname: "/client/home/workout/[workoutId]",
      params: { workoutId, ...(active ? { resume: String(Date.now()) } : {}) } });
    else router.navigate("/client/home");
  } catch { Alert.alert("Workout unavailable", "Your saved workout could not be loaded. Please try again."); }
}

export function AppQuickAccessMenu({ role, dockInsets, renderBar, onClose }: {
  role: NavigationRole;
  dockInsets: StyleProp<ViewStyle>;
  renderBar: (menu: OpenMenu) => ReactNode;
  onClose: DismissMenu;
}) {
  const leave = useGuardedNavigation();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const [distance, setDistance] = useState(0);
  const [exit, setExit] = useState<{ next?: () => void } | null>(null);
  const items = role === "client" ? clientItems : coachItems;
  const selectedPath = items.filter(({ label, path }) => pathname === path || (label !== "Home" && pathname.startsWith(`${path}/`)))
    .sort((a, b) => b.path.length - a.path.length)[0]?.path;

  const measured = distance > 0;
  const progress = useDisclosureMotion({ open: !exit, ready: measured || !!exit, onClosed: () => onClose(exit?.next) });

  function dismiss(next?: () => void) {
    setExit(current => current ?? { next });
  }

  const close = () => dismiss();
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={close}>
      <View style={[styles.overlay, dockInsets, Platform.OS === "web" ? styles.webTop : { paddingTop: insets.top + spacing.md }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: progress }]}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button"
            accessibilityLabel="Dismiss quick access menu" onPress={close} />
        </Animated.View>
        {/* Include the gap in the slide distance so the panel rises from the bar's edge. */}
        <View pointerEvents="box-none" style={styles.clip} onLayout={e => setDistance(e.nativeEvent.layout.height)}>
          <Animated.View testID="k2f-quick-menu" style={[styles.panel, compact && styles.compactPanel,
            { opacity: measured ? 1 : 0, transform: [{ translateY }] }]}>
            <ScrollView style={styles.list} contentContainerStyle={styles.content}>
              {items.map((item) => {
                const selected = item.path === selectedPath;
                return (
                  <Pressable key={item.label} accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected }} aria-current={selected ? "page" : undefined}
                    onPress={() => dismiss(item.path === pathname ? undefined : () =>
                      leave(item.label === "Workout" ? openWorkout : () => router.navigate(item.path)))}
                    style={({ pressed }) => [styles.row, (selected || pressed) && styles.highlight]}>
                    <SymbolView name={item.icon} size={spacing.lg} tintColor={colors.primaryDark} />
                    <Text style={[styles.rowLabel, selected && styles.selectedLabel]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
        {renderBar({ dismiss, progress })}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  webTop: { paddingTop: `calc(${spacing.md}px + env(safe-area-inset-top, 0px))` },
  shade: { backgroundColor: colors.overlay },
  clip: { alignSelf: "stretch", marginHorizontal: navigation.barMinHeight / 2, paddingBottom: spacing.sm,
    flexShrink: 1, minHeight: 0, overflow: "hidden" },
  panel: { alignSelf: "center", width: "100%", maxWidth: navigation.menuMaxWidth, flexShrink: 1, minHeight: 0,
    backgroundColor: colors.surface, padding: spacing.md, borderRadius: radii.card,
    borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  compactPanel: { padding: spacing.sm },
  list: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { padding: spacing.xs, gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    minHeight: layout.minTouchTarget, padding: spacing.sm, borderRadius: radii.button },
  rowLabel: { flexShrink: 1, textAlign: "center", fontSize: typography.body, fontWeight: "600", color: colors.text },
  selectedLabel: { color: colors.primaryDark },
  highlight: { backgroundColor: colors.surfaceMuted },
});
