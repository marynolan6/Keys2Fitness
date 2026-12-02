import { useIsFocused } from "expo-router";
import { useBottomTabBarHeight } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from "react";
import { Animated, Platform, StyleSheet, Text, View, type KeyDownEvent, type ScrollViewInstance } from "react-native";
import { GestureDetector, usePanGesture, type PanGestureConfig } from "react-native-gesture-handler";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { exerciseDropIndex, type RowFrame } from "@/workouts/exerciseOrder";
import type { DraftExercise } from "@/workouts/workoutLibraryModel";

type Props = {
  exercises: DraftExercise[]; disabled: boolean; onMove: (id: string, toIndex: number) => void;
  scroll: RefObject<ScrollViewInstance | null>; scrollY: RefObject<number>; onDragChange: (active: boolean) => void;
};
type Drag = {
  id: string; rows: DraftExercise[]; boxes: RowFrame[]; from: number; to: number;
  startY: number; fingerY: number; initialScroll: number; top: number; bottom: number;
};

export function ExerciseOrderList({ exercises, disabled, onMove, scroll, scrollY, onDragChange }: Props) {
  const focused = useIsFocused();
  const enabled = focused && !disabled && exercises.length > 1;
  const bar = useBottomTabBarHeight();
  const heights = useRef(new Map<string, number>());
  const active = useRef<Drag | null>(null);
  const frame = useRef<number | undefined>(undefined);
  const [translation] = useState(() => new Animated.Value(0));
  const [preview, setPreview] = useState<{ from: number; to: number; step: number } | null>(null);

  const clear = useCallback(() => {
    if (!active.current) return;
    active.current = null;
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    setPreview(null); onDragChange(false);
  }, [onDragChange]);
  useEffect(() => clear, [clear, enabled, exercises]);

  const dragging = preview !== null;
  useEffect(() => {
    if (!dragging || Platform.OS !== "web") return;
    // Permit native touch scrolling before the hold, but keep the pointer during a drag.
    const preventScroll = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener("touchmove", preventScroll, { passive: false });
    return () => document.removeEventListener("touchmove", preventScroll);
  }, [dragging]);

  function update(d: Drag) {
    const first = d.boxes[0], last = d.boxes[d.boxes.length - 1], source = d.boxes[d.from];
    const dy = Math.max(first.y - source.y, Math.min(last.y + last.height - source.y - source.height,
      d.fingerY - d.startY + scrollY.current - d.initialScroll));
    translation.setValue(dy);
    const to = exerciseDropIndex(d.boxes, d.from, dy);
    if (d.to !== to) {
      d.to = to;
      setPreview({ from: d.from, to, step: source.height + spacing.sm });
    }
  }

  function begin(id: string, y: number) {
    if (!enabled || active.current) return;
    // Web measures size changes, not a same-sized row moving to a new slot.
    const boxes: RowFrame[] = [];
    let top = 0;
    for (const row of exercises) {
      const height = heights.current.get(row.id);
      if (!height) return;
      boxes.push({ y: top, height }); top += height + spacing.sm;
    }
    const from = exercises.findIndex(row => row.id === id);
    if (from < 0) return;
    const d: Drag = { id, rows: exercises, boxes, from, to: from, startY: y, fingerY: y, initialScroll: scrollY.current, top: -Infinity, bottom: Infinity };
    active.current = d; translation.setValue(0); onDragChange(true);
    setPreview({ from, to: from, step: boxes[from].height + spacing.sm });
    scroll.current?.measureInWindow((_x, top, _w, height) => { d.top = top; d.bottom = top + height - bar; });
    // Keep a held item moving through a long list even when the finger stops at the viewport edge.
    function tick() {
      if (active.current !== d) return;
      update(d);
      const edge = layout.minTouchTarget;
      const speed = d.fingerY < d.top + edge && d.to > 0 ? (d.fingerY - d.top - edge) / edge
        : d.fingerY > d.bottom - edge && d.to < boxes.length - 1 ? (d.fingerY - d.bottom + edge) / edge : 0;
      if (speed) scroll.current?.scrollTo({ y: Math.max(0, scrollY.current + Math.max(-1, Math.min(1, speed)) * spacing.sm), animated: false });
      frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }

  function finish(id: string, canceled: boolean, y: number) {
    const d = active.current;
    if (!d || d.id !== id) return;
    if (enabled && !canceled && d.rows === exercises) {
      d.fingerY = y; update(d); onMove(id, d.to);
    }
    clear();
  }

  return <View style={styles.list}>{exercises.map(({ id, name }, index) => {
    const held = preview?.from === index;
    const shift = !preview ? 0 : index > preview.from && index <= preview.to ? -1 : index < preview.from && index >= preview.to ? 1 : 0;
    return <Animated.View key={id} onLayout={({ nativeEvent: { layout: box } }) => { heights.current.set(id, box.height); }}
      style={{ zIndex: held ? 1 : 0, transform: [{ translateY: held ? translation : shift * (preview?.step ?? 0) }] }}>
      <OrderRow name={name.trim() || "Unnamed exercise"} index={held ? preview.to : index + shift} count={exercises.length} enabled={enabled} held={held}
        begin={y => begin(id, y)} track={y => { if (active.current?.id === id) active.current.fingerY = y; }} finish={(canceled, y) => finish(id, canceled, y)}
        move={to => { if (enabled && !active.current) onMove(id, to); }} />
    </Animated.View>;
  })}</View>;
}

function OrderRow({ name, index, count, enabled, held, begin, track, finish, move }: {
  name: string; index: number; count: number; enabled: boolean; held: boolean;
  begin: (y: number) => void; track: (y: number) => void; finish: (canceled: boolean, y: number) => void; move: (to: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const node = useRef<ComponentRef<typeof View>>(null);
  // RNGH 3 reapplies the recognizer config after a move. Preserve the detector's native browser scrolling there too.
  const config: PanGestureConfig & { touchAction?: "pan-y" } = { enabled, activateAfterLongPress: 350, maxPointers: 1, disableReanimated: true,
    touchAction: Platform.OS === "web" ? "pan-y" : undefined,
    onActivate: e => begin(e.absoluteY), onUpdate: e => track(e.absoluteY), onDeactivate: e => finish(e.canceled, e.absoluteY) };
  const pan = usePanGesture(config);
  function keyDown(e: KeyDownEvent) {
    const { key } = e.nativeEvent;
    if (!enabled || (key !== "ArrowUp" && key !== "ArrowDown")) return;
    e.preventDefault(); move(index + (key === "ArrowUp" ? -1 : 1));
    requestAnimationFrame(() => node.current?.focus());
  }
  return <GestureDetector gesture={pan} touchAction="pan-y" userSelect="none" enableContextMenu={false}>
    <View ref={node} accessible focusable={enabled} tabIndex={enabled ? 0 : -1} accessibilityRole={enabled ? "adjustable" : "text"}
      accessibilityLabel={`${name}, position ${index + 1} of ${count}`} accessibilityState={{ disabled: !enabled }}
      aria-valuemin={1} aria-valuemax={count} aria-valuenow={index + 1} accessibilityHint="Adjust to move earlier or later in the workout."
      accessibilityActions={enabled ? [...(index > 0 ? [{ name: "decrement", label: "Move earlier" }] : []), ...(index < count - 1 ? [{ name: "increment", label: "Move later" }] : [])] : []}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => { if (actionName === "increment") move(index + 1); else if (actionName === "decrement") move(index - 1); }}
      onKeyDown={keyDown} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={[styles.row, enabled && styles.movable, focused && styles.focused, held && styles.held]}>
      <Text style={styles.name}>{index + 1}. {name}</Text>
      {enabled && <SymbolView name={{ ios: "line.3.horizontal", android: "drag_handle", web: "drag_handle" }} size={spacing.lg} tintColor={colors.primaryDeep} accessible={false} aria-hidden />}
    </View>
  </GestureDetector>;
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm }, row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.background, borderRadius: radii.control, borderWidth: 1, borderColor: colors.border },
  movable: { borderColor: colors.controlBorder }, held: { backgroundColor: colors.surfaceMuted, borderColor: colors.primaryDeep },
  focused: { outlineColor: colors.primaryDeep, outlineWidth: 2, outlineStyle: "solid" }, name: { ...textStyles.label, flex: 1 },
});
