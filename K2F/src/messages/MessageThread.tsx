import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { useContext, useEffect, useRef, type PropsWithChildren, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, type ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboardOpen } from "@/components/KeyboardViewport";
import { pageContent, spacing } from "@/theme";

// Only the conversation shrinks when the keyboard opens or a draft grows to several lines.
export function MessageThread({ header, children, composer, search = false }: PropsWithChildren<{
  header: ReactNode; composer?: ReactNode; search?: boolean;
}>) {
  const scroll = useRef<ScrollViewInstance>(null);
  const keyboard = useKeyboardOpen();
  const bar = useContext(BottomTabBarHeightContext);
  const insets = useSafeAreaInsets();
  const bottom = keyboard ? 0 : bar ?? Math.max(0, insets.bottom - spacing.sm);
  const frame = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (frame.current !== undefined) cancelAnimationFrame(frame.current); }, []);
  function revealMessages() {
    // Android can report the new layout before the native scroll range changes.
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (search) scroll.current?.scrollTo({ y: 0, animated: false });
      else scroll.current?.scrollToEnd({ animated: false });
    });
  }
  return <KeyboardAvoidingView style={styles.screen} behavior="padding" enabled={Platform.OS === "ios"}>
    {header}
    <ScrollView ref={scroll} style={styles.list} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "none"}
      onContentSizeChange={revealMessages} onLayout={revealMessages}>
      {children}
    </ScrollView>
    {composer && <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: bottom }}>{composer}</View>}
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: "100%", maxWidth: pageContent.maxWidth, alignSelf: "center" },
  list: { flex: 1, minHeight: 0 },
  messages: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
