import { useState, type PropsWithChildren } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useDisclosureMotion } from "@/hooks/useDisclosureMotion";

export function Expandable({ expanded, children }: PropsWithChildren<{ expanded: boolean }>) {
  const [height, setHeight] = useState(0);
  const progress = useDisclosureMotion({ open: expanded, ready: height > 0, animateHeight: true, onClosed: () => setHeight(0) });
  if (!expanded && !height) return null;
  return <Animated.View aria-hidden={!expanded} pointerEvents={expanded ? "auto" : "none"}
    style={{ height: Animated.multiply(progress, height), overflow: "hidden" }}>
    {/* Measure at the available width, independently of the animated clip height. */}
    <View style={styles.content} onLayout={event => setHeight(event.nativeEvent.layout.height)}>{children}</View>
  </Animated.View>;
}

const styles = StyleSheet.create({ content: { position: "absolute", top: 0, left: 0, right: 0 } });
