import { useState, type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useReducedMotion } from "@/components/Motion";
import { motion } from "@/theme";

export function Expandable({ expanded, children }: PropsWithChildren<{ expanded: boolean }>) {
  const [height, setHeight] = useState(0);
  const reduced = useReducedMotion();
  if (!expanded && (reduced || !height)) {
    // An instant close has no transition end. Forget the height so hidden fields stay unmounted.
    if (height) setHeight(0);
    return null;
  }
  return <Animated.View aria-hidden={!expanded} pointerEvents={expanded ? "auto" : "none"}
    onCSSTransitionEnd={() => { if (!expanded) setHeight(0); }}
    style={{ height: expanded ? height : 0, overflow: "hidden", transitionProperty: "height",
      transitionDuration: reduced ? 0 : expanded ? motion.expand : motion.exit, transitionTimingFunction: expanded ? "ease-out" : "ease-in" }}>
    {/* Measure at the available width, independently of the animated clip height. */}
    <View style={styles.content} onLayout={event => setHeight(event.nativeEvent.layout.height)}>{children}</View>
  </Animated.View>;
}

const styles = StyleSheet.create({ content: { position: "absolute", top: 0, left: 0, right: 0 } });
