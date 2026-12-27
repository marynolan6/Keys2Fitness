import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

// Modals render outside the resized root view.
const KeyboardTop = createContext<number | undefined>(undefined);
export function useKeyboardOpen() { return useContext(KeyboardTop) !== undefined; }
export function useKeyboardTop() { return useContext(KeyboardTop); }

// Android may resize the window itself. iOS scroll views handle their own keyboard insets.
export function KeyboardViewport({ children }: PropsWithChildren) {
  const [top, setTop] = useState(() => Keyboard.metrics?.()?.screenY);
  useEffect(() => {
    if (Platform.OS === "web") {
      const viewport = window.visualViewport;
      if (!viewport) return;
      const resize = () => {
        const covered = viewport.scale === 1 && viewport.height < window.innerHeight && document.activeElement?.matches("input, textarea");
        setTop(covered ? viewport.height : undefined);
      };
      resize();
      viewport.addEventListener("resize", resize);
      return () => viewport.removeEventListener("resize", resize);
    }
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", event => setTop(event.endCoordinates.screenY));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setTop(undefined));
    return () => { show.remove(); hide.remove(); };
  }, []);

  return <KeyboardTop.Provider value={top}>
    {Platform.OS === "android" ? <KeyboardAvoidingView style={styles.screen} behavior="padding">{children}</KeyboardAvoidingView> :
      <View style={Platform.OS === "web" && top ? { height: top } : styles.screen}>{children}</View>}
  </KeyboardTop.Provider>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
