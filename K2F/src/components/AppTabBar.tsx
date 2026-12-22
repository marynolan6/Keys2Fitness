import { Tabs } from "expo-router";
import { BottomTabBarHeightCallbackContext, type BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { type ComponentProps, type ComponentRef, Fragment, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Animated, AppState, BackHandler, Keyboard, PixelRatio, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { MessageCount } from "@/components/MessageCount";
import { useKeyboardOpen } from "@/components/KeyboardViewport";
import { AppQuickAccessMenu } from "@/components/AppQuickAccessMenu";
import type { NavigationRole } from "@/profile/quickActions";
import { QuickActionProvider } from "@/profile/QuickActionPreferences";
import { useGuardedNavigation } from "@/forms/UnsavedChanges";
import { useDisclosureMotion } from "@/hooks/useDisclosureMotion";
import { actionColors, colors, layout, navigation, spacing, typography } from "@/theme";

const clientTabIcons = {
  home: { ios: "house.fill", android: "home", web: "home" },
  progress: { ios: "chart.bar.fill", android: "bar_chart", web: "bar_chart" },
  messages: { ios: "message.fill", android: "chat", web: "chat" },
  profile: { ios: "person.fill", android: "person", web: "person" },
} as const;

const coachTabIcons = {
  index: clientTabIcons.home,
  client_list: { ios: "person.2.fill", android: "group", web: "group" },
  messages: clientTabIcons.messages,
  profile: clientTabIcons.profile,
} as const;

export function AppTabs({ role, children }: PropsWithChildren<{ role: NavigationRole }>) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Keep the native parent in place when aria-hidden changes during keyboard dismissal.
  return <QuickActionProvider role={role}><Tabs backBehavior="history" screenOptions={{ headerShown: false }}
    screenLayout={({ children: screen }) => <View collapsable={false} style={styles.screen} aria-hidden={menuOpen}
      {...(Platform.OS === "web" && { inert: menuOpen })}>{screen}</View>}
    tabBar={props => <AppTabBar {...props} role={role} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />}>
    {children}
  </Tabs></QuickActionProvider>;
}

function AppTabBar({ role, state, descriptors, emitter, navigateToTab, insets, menuOpen, setMenuOpen }: BottomTabBarProps & {
  role: NavigationRole; menuOpen: boolean; setMenuOpen: (open: boolean) => void;
}) {
  const plus = useRef<ComponentRef<typeof Pressable>>(null);
  const keyboardOpen = useKeyboardOpen();
  const backdrop = useRef<ComponentRef<typeof Pressable>>(null);
  const lastTab = useRef<ComponentRef<typeof Pressable>>(null);
  const [distance, setDistance] = useState(0);
  const [exit, setExit] = useState<{ next?: () => void } | null>(null);
  const leave = useGuardedNavigation();
  const reportHeight = useContext(BottomTabBarHeightCallbackContext);
  const { fontScale } = useWindowDimensions();
  const [barWidth, setBarWidth] = useState(0);
  const showLabels = barWidth >= navigation.minLabeledWidth * fontScale;
  const tabIcons: Record<string, ComponentProps<typeof SymbolView>["name"]> =
    role === "client" ? clientTabIcons : coachTabIcons;
  const routes = state.routes.filter((route) => Object.hasOwn(tabIcons, route.name));
  const currentRoute = state.routes[state.index].name;
  const activeTab = role === "coach" && currentRoute.startsWith("subscreens/") ? "profile" : currentRoute;

  const dockInsets = Platform.OS === "web" ? styles.webInsets : {
    paddingTop: insets.top + spacing.md,
    paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md,
  };
  const bottom = Platform.OS === "web" ? styles.webBottom : {
    paddingBottom: PixelRatio.roundToNearestPixel(Math.max(navigation.bottomGap, insets.bottom + spacing.xs)),
  };

  const dismiss = useCallback((next?: () => void) => setExit(current => current ?? { next }), []);
  const progress = useDisclosureMotion({
    open: menuOpen && !exit,
    openDuration: 300,
    ready: distance > 0 || !!exit,
    onClosed() {
      setMenuOpen(false);
      setDistance(0);
      setExit(null);
      if (exit?.next) exit.next();
      else if (Platform.OS === "web") plus.current?.focus();
    },
  });
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "45deg"] });

  useEffect(() => {
    if (!menuOpen) return;
    const subscription = AppState.addEventListener("change", state => { if (state === "background") dismiss(); });
    return () => subscription.remove();
  }, [menuOpen, dismiss]);

  useEffect(() => {
    if (!menuOpen) return;
    if (Platform.OS === "android") {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => { dismiss(); return true; });
      return () => sub.remove();
    }
    if (Platform.OS !== "web") return;
    backdrop.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") dismiss();
      if (event.key !== "Tab") return;
      const [from, to] = event.shiftKey ? [backdrop, lastTab] : [lastTab, backdrop];
      if (event.target === from.current) { event.preventDefault(); to.current?.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen, dismiss]);

  if (keyboardOpen && !menuOpen) return null;

  // Only the oval and bottom inset count toward the screen's scroll clearance.
  const bar = (
    <View pointerEvents="box-none" style={[styles.base, bottom]} onLayout={e => reportHeight?.(e.nativeEvent.layout.height)}>
      <View pointerEvents={Platform.OS === "web" ? "auto" : "box-none"} testID="k2f-tab-bar"
        style={styles.bar} onLayout={({ nativeEvent }) => setBarWidth(nativeEvent.layout.width)}>
        {/* Native View hit boxes are rectangular. Only the painted oval should intercept touches between tabs. */}
        {Platform.OS !== "web" && <Svg style={StyleSheet.absoluteFill} pointerEvents="box-none" accessible={false} aria-hidden>
          <Rect width="100%" height="100%" ry="50%" fill={colors.surface} onStartShouldSetResponder={() => true} />
        </Svg>}
        {routes.map((route, index) => {
          const selected = route.name === activeTab;
          const label = descriptors[route.key].options.title ?? route.name;
          const open = () => {
            const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!event.defaultPrevented) navigateToTab(route.key);
          };
          const press = () => selected ? open() : leave(open);
          return (
            <Fragment key={route.key}>
              {index === 2 && <Pressable ref={plus} accessibilityRole="button"
                accessibilityLabel={menuOpen ? "Close quick access menu" : "Open quick access menu"}
                aria-expanded={menuOpen} onPress={() => {
                  if (menuOpen) dismiss();
                  else { Keyboard.dismiss(); setMenuOpen(true); }
                }}
                style={({ pressed }) => [styles.add, pressed && styles.addPressed]}>
                {({ pressed }) => <>
                  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: navigation.actionRadius,
                    opacity: progress, backgroundColor: pressed ? actionColors.danger.pressed : actionColors.danger.fill }]} />
                  <Animated.View pointerEvents="none" style={{ transform: [{ rotate }] }}>
                    <SymbolView name={{ ios: "plus", android: "add", web: "add" }} size={typography.title}
                      tintColor={colors.surface} accessible={false} aria-hidden />
                  </Animated.View>
                </>}
              </Pressable>}
              <Pressable ref={index === routes.length - 1 ? lastTab : undefined}
                accessibilityRole="tab" accessibilityLabel={label} aria-selected={selected}
                onPress={() => menuOpen ? dismiss(press) : press()}
                onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
                style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
                {({ pressed }) => {
                  const tint = pressed ? colors.primaryDeep : selected ? colors.primaryDark : navigation.inactiveTint;
                  return <>
                    <View style={styles.iconSlot}>
                      <SymbolView name={tabIcons[route.name]} size={spacing.lg} tintColor={tint} accessible={false} aria-hidden />
                      {route.name === "messages" && <MessageCount viewer={role} />}
                    </View>
                    {showLabels && <Text style={[styles.label, selected && styles.activeLabel, { color: tint }]}>{label}</Text>}
                  </>;
                }}
              </Pressable>
            </Fragment>
          );
        })}
      </View>
    </View>
  );

  // Moving the bar into a separate Modal window left blank frames on Android.
  return (
    <View collapsable={false} pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.dock, dockInsets]}
      role={menuOpen ? "dialog" : undefined} aria-modal={menuOpen} accessibilityViewIsModal={menuOpen}
      onAccessibilityEscape={menuOpen ? () => dismiss() : undefined}>
      {menuOpen && <>
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: progress }]}>
          <Pressable ref={backdrop} style={StyleSheet.absoluteFill} accessibilityRole="button"
            accessibilityLabel="Dismiss quick access menu" onPress={() => dismiss()} />
        </Animated.View>
        <AppQuickAccessMenu progress={progress} distance={distance} onMeasure={setDistance} dismiss={dismiss} />
      </>}
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  dock: { justifyContent: "flex-end" },
  shade: { backgroundColor: colors.overlay },
  base: { alignItems: "center" },
  webInsets: { paddingTop: `calc(${spacing.md}px + env(safe-area-inset-top, 0px))`,
    paddingLeft: `calc(${spacing.md}px + env(safe-area-inset-left, 0px))`,
    paddingRight: `calc(${spacing.md}px + env(safe-area-inset-right, 0px))` },
  webBottom: { paddingBottom: `max(${navigation.bottomGap}px, calc(${spacing.xs}px + env(safe-area-inset-bottom, 0px)))` },
  bar: { flexDirection: "row", alignItems: "center", width: "100%", maxWidth: layout.maxContentWidth,
    minHeight: navigation.barMinHeight, borderRadius: navigation.pillRadius, backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    ...navigation.barShadow },
  tab: { flex: 1, minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget,
    alignItems: "center", justifyContent: "center", gap: spacing.xs, borderRadius: navigation.pillRadius },
  iconSlot: { alignSelf: "stretch", alignItems: "center", height: spacing.lg },
  activeLabel: { fontWeight: "600" },
  label: { fontSize: typography.caption, textAlign: "center" },
  pressed: { backgroundColor: colors.surfaceMuted },
  add: { width: navigation.actionSize, height: navigation.actionSize, marginHorizontal: spacing.xs,
    borderRadius: navigation.actionRadius, backgroundColor: navigation.actionColor,
    alignItems: "center", justifyContent: "center", ...navigation.actionShadow },
  addPressed: { backgroundColor: navigation.actionPressedColor },
});
