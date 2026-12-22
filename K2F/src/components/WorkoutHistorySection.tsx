import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PulsePressable } from "@/components/PulsePressable";
import { Modal } from "@/components/Motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WorkoutHistoryDetails } from "@/components/WorkoutHistoryDetails";
import { SheetHeading } from "@/components/BackButton";
import type { useClientWorkoutHistory } from "@/hooks/useWorkoutHistory";
import { workoutHistoryTotals, type WorkoutHistoryEntry } from "@/workouts/workoutSessionModel";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

const RECENT_LIMIT = 3;
const rowDate = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
});

function HistoryRow({ entry, onPress }: { entry: WorkoutHistoryEntry; onPress: () => void }) {
  const title = entry.title.trim() || "Untitled workout";
  const status = entry.session.outcome === "completed" ? "Completed" : "Ended early";
  const date = new Date(entry.session.finishedAt);
  const validDate = Number.isFinite(date.getTime());
  const dateLabel = validDate ? rowDate.format(date) : "Date unavailable";
  return <PulsePressable accessibilityLabel={`View ${title}, ${status.toLowerCase()}, ${validDate ? date.toLocaleString() : dateLabel}`}
    accessibilityHint="Opens the recorded sets for this workout" onPress={onPress}
    style={styles.entry}>
    <View style={styles.entryText}>
      <Text style={styles.label}>{title}</Text>
      <Text style={styles.muted}>{dateLabel} · {status}</Text>
    </View>
    <Text accessible={false} style={styles.chevron}>›</Text>
  </PulsePressable>;
}

export function WorkoutHistorySection({ history, title = "Workout history" }: { history: ReturnType<typeof useClientWorkoutHistory>; title?: string }) {
  const { client, status, retry } = history;
  const totals = workoutHistoryTotals(history.entries);
  const minutes = Math.floor(totals.activeMs / 60_000);
  const hasMore = history.visibleEntries.length > RECENT_LIMIT;
  const shown = history.expanded ? history.visibleEntries : history.visibleEntries.slice(0, RECENT_LIMIT);
  const includeEarly = history.filter === "all";
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const feedback = status === "unavailable" ? <Text style={styles.body}>Choose a demo client on Home to see their workout history.</Text> : status === "error" ? <>
    <Text accessibilityRole="alert" style={styles.body}>Workout history could not be loaded. Your saved records have not been changed.</Text>
    <PulsePressable onPress={retry} style={styles.button}>
      <Text style={styles.link}>Retry workout history</Text>
    </PulsePressable>
  </> : status !== "ready" ? <Text accessibilityLiveRegion="polite" style={styles.body}>Loading workout history…</Text> : null;

  return <View style={[styles.card, !compact && styles.roomy]}>
    <View style={styles.content} importantForAccessibility={history.detailOpen ? "no-hide-descendants" : "auto"}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
        {client && <Text style={styles.context}
          accessibilityLabel={`Demo client: ${client.name}. Saved on this device.`}>Demo · {client.name}</Text>}
      </View>
      {feedback ?? (history.entries.length === 0 ? (
        <Text accessibilityLiveRegion="polite" style={styles.muted}>Finish a workout to see it here.</Text>
      ) : <>
        <Text accessibilityLiveRegion="polite" style={styles.muted}>{totals.completed > 0
          ? `${totals.completed} completed${totals.activeMs > 0 ? ` · ${minutes || "<1"} min active` : ""}`
          : "No completed workouts yet."}</Text>
        {shown.length > 0 && <View>{shown.map((entry) => <HistoryRow key={JSON.stringify([entry.session.workoutId, entry.id])}
          entry={entry} onPress={() => history.dispatch({ type: "select", key: { workoutId: entry.session.workoutId, sessionId: entry.id } })} />)}</View>}
        {(totals.endedEarly > 0 || hasMore) && <View style={styles.actions}>
          {hasMore && <PulsePressable accessibilityState={{ expanded: history.expanded }}
            onPress={() => history.dispatch({ type: "toggle-expanded" })} style={styles.button}>
            <Text style={styles.link}>{history.expanded ? "Show recent" : `Show all ${history.visibleEntries.length} workouts`}</Text>
          </PulsePressable>}
          {totals.endedEarly > 0 && <PulsePressable accessibilityState={{ expanded: includeEarly }}
            onPress={() => history.dispatch({ type: "filter", filter: includeEarly ? "completed" : "all" })}
            style={styles.button}>
            <Text style={styles.link}>{includeEarly ? "Hide" : "Show"} early finishes ({totals.endedEarly})</Text>
          </PulsePressable>}
        </View>}
      </>)}
    </View>
    <Modal visible={history.detailOpen} transparent animationType="slide" onRequestClose={() => history.dispatch({ type: "back" })}>
      <View style={[styles.overlay, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md,
        paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md }]}>
        <View accessibilityViewIsModal style={[styles.modal, !compact && styles.roomy]}>
          <SheetHeading backLabel="Back to workout history" onBack={() => history.dispatch({ type: "back" })}>Recorded workout</SheetHeading>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.detail}>
            {feedback ?? (history.detail ? <WorkoutHistoryDetails entry={history.detail} />
              : <Text style={styles.body}>This workout record is unavailable for the selected client. Return to workout history and choose another record.</Text>)}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.md },
  content: { gap: spacing.sm },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: spacing.sm, rowGap: spacing.xs },
  heading: { ...textStyles.section, flexShrink: 1 },
  context: { color: colors.textMuted, fontSize: typography.caption, flexShrink: 1 },
  body: { color: colors.text, fontSize: typography.body, lineHeight: typography.bodyLineHeight },
  muted: { color: colors.textMuted, fontSize: typography.label },
  label: { color: colors.text, fontSize: typography.body, fontWeight: "600" },
  link: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline", textAlign: "center" },
  entry: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: layout.minTouchTarget,
    paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  entryText: { flex: 1, minWidth: 0, gap: spacing.xs },
  chevron: { color: colors.primaryDark, fontSize: typography.heading },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.sm, justifyContent: "space-between" },
  button: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, maxWidth: "100%", justifyContent: "center", alignItems: "center", padding: spacing.sm, borderRadius: radii.button },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center" },
  modal: { flex: 1, width: "100%", maxWidth: layout.maxContentWidth, padding: spacing.md,
    backgroundColor: colors.surface, borderRadius: radii.card, gap: spacing.md },
  roomy: { padding: spacing.lg },
  scroll: { flex: 1 },
  detail: { paddingBottom: spacing.sm },
});
