import { Tabs } from "expo-router";
import { BottomTabBarHeightCallbackContext } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { ComponentProps, Fragment, useContext, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Rect } from "react-native-svg";
import { MessageCount } from "@/components/MessageCount";
import { AppQuickAccessMenu, type NavigationRole } from "@/components/AppQuickAccessMenu";
import { useGuardedNavigation } from "@/forms/UnsavedChanges";
import { colors, layout, navigation, radii, spacing, typography } from "@/theme";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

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

export function AppTabBar({ role, state, descriptors, emitter, navigateToTab }: TabBarProps & { role: NavigationRole }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const leave = useGuardedNavigation();
  const reportHeight = useContext(BottomTabBarHeightCallbackContext);
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [barWidth, setBarWidth] = useState(0);
  const showLabels = barWidth >= navigation.minLabeledWidth * fontScale;
  const tabIcons: Record<string, ComponentProps<typeof SymbolView>["name"]> =
    role === "client" ? clientTabIcons : coachTabIcons;
  const routes = state.routes.filter((route) => Object.hasOwn(tabIcons, route.name));
  const currentRoute = state.routes[state.index].name;
  const activeTab = role === "coach" && currentRoute.startsWith("subscreens/") ? "profile" : currentRoute;

  return (
    <View pointerEvents="box-none" onLayout={(event) => reportHeight?.(event.nativeEvent.layout.height)}
      style={[styles.base, Platform.OS === "web" ? styles.webInsets : {
        paddingBottom: Math.max(navigation.bottomGap, insets.bottom + spacing.xs),
        paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md,
      }]}>
      <View pointerEvents={Platform.OS === "web" ? "auto" : "box-none"} testID="k2f-tab-bar" style={styles.bar}
        onLayout={({ nativeEvent }) => setBarWidth(nativeEvent.layout.width)}>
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
          return (
            <Fragment key={route.key}>
              {index === 2 && <Pressable accessibilityRole="button" accessibilityLabel="Open quick access menu"
                aria-expanded={menuOpen} onPress={() => setMenuOpen(true)}
                style={({ pressed }) => [styles.add, pressed && styles.addPressed]}>
                <SymbolView name={{ ios: "plus", android: "add", web: "add" }} size={typography.title} tintColor={colors.surface} accessible={false} aria-hidden />
              </Pressable>}
              <Pressable accessibilityRole="tab" accessibilityLabel={label} aria-selected={selected}
                onPress={() => selected ? open() : leave(open)}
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
      <AppQuickAccessMenu role={role} visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  webInsets: { paddingLeft: `calc(${spacing.md}px + env(safe-area-inset-left, 0px))`,
    paddingRight: `calc(${spacing.md}px + env(safe-area-inset-right, 0px))`,
    paddingBottom: `max(${navigation.bottomGap}px, calc(${spacing.xs}px + env(safe-area-inset-bottom, 0px)))` },
  bar: { flexDirection: "row", alignItems: "center", width: "100%", maxWidth: layout.maxContentWidth,
    minHeight: navigation.barMinHeight, borderRadius: navigation.pillRadius, backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    ...navigation.barShadow },
  tab: { flex: 1, minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget,
    alignItems: "center", justifyContent: "center", gap: spacing.xs, borderRadius: radii.button },
  iconSlot: { alignSelf: "stretch", alignItems: "center", height: spacing.lg },
  activeLabel: { fontWeight: "600" },
  label: { fontSize: typography.caption, textAlign: "center" },
  pressed: { backgroundColor: colors.surfaceMuted },
  add: { width: navigation.actionSize, height: navigation.actionSize, marginHorizontal: spacing.xs,
    borderRadius: navigation.actionRadius, backgroundColor: navigation.actionColor,
    alignItems: "center", justifyContent: "center", ...navigation.actionShadow },
  addPressed: { backgroundColor: navigation.actionPressedColor },
});
