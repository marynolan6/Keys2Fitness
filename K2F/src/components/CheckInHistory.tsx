import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  buildCheckInRows,
  type CheckIn,
  type CheckInRow,
  groupCheckInsByMonth,
} from "@/checkins/checkIn";
import {
  applyToSampleCheckIn,
  draftFromSampleCheckIn,
  emptyCheckInDraft,
  localDateString,
  sampleCheckInFromValues,
} from "@/checkins/checkInForm";
import { addCheckIn, deleteCheckIn, updateCheckIn } from "@/checkins/checkInStore";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CheckInForm } from "@/components/CheckInForm";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";
import { useQuickAction } from "@/hooks/useQuickAction";
import { GoalNoDataNotice } from "@/components/GoalStatusBanner";
import { formatMeasurement, formatSignedMeasurement } from "@/goals/goal";
import { calendarDateLabel } from "@/utils/calendarDate";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

type RowAction = { kind: "form"; entry?: CheckIn } | { id: string; kind: "confirm-delete" } | null;

export function CheckInHistory({ clientId, checkIns, reveal, children }: {
  clientId: string; checkIns: readonly CheckIn[]; reveal: () => void; children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<RowAction>(null);
  const { saved, confirmSave } = useSaveConfirmation(() => setAction(null));
  function edit(entry?: CheckIn) {
    reveal();
    if (!saved) setAction({ kind: "form", entry });
  }
  useQuickAction(() => edit(), !saved);
  const entry = action?.kind === "form" ? action.entry : undefined;
  const today = localDateString();

  // Keep the form above the chart: saving a new date can change the chart's height.
  return <>
    <View style={styles.quick}>
      {action?.kind === "form" ? <CheckInForm key={entry?.id ?? "new"} isEditing={!!entry} today={today}
        initialDraft={entry ? draftFromSampleCheckIn(entry) : emptyCheckInDraft(today)} saved={saved}
        onCancel={() => setAction(null)} onSave={values => {
          if (entry) updateCheckIn(clientId, applyToSampleCheckIn(entry, values));
          else addCheckIn(clientId, sampleCheckInFromValues(values));
          confirmSave();
        }} /> : <ActionButton label="Add check-in" disabled={!!action} onPress={() => edit()} />}
    </View>
    {children}
    <View style={styles.card}>
      <ActionButton label={`Check-in history (${checkIns.length})`} secondary expanded={expanded}
        disabled={action?.kind === "confirm-delete"} onPress={() => setExpanded(!expanded)} />
      {expanded && (checkIns.length === 0 ? (
        <GoalNoDataNotice
          title="No check-ins yet"
          body="Each time you or your coach record a check-in, it will be listed here with your weight and measurements."
        />
      ) : (
        groupCheckInsByMonth(buildCheckInRows(checkIns)).map((month) => (
          <View key={month.title} style={styles.month}>
            <Text accessibilityRole="header" style={styles.monthTitle}>{month.title}</Text>
            {month.rows.map((row) => (
                <CheckInListItem
                  key={row.checkIn.id}
                  row={row}
                  canEdit={!action}
                  confirmingDelete={action?.kind === "confirm-delete" && action.id === row.checkIn.id}
                  onEdit={() => edit(row.checkIn)}
                  onAskDelete={() => setAction({ id: row.checkIn.id, kind: "confirm-delete" })}
                  onCancelDelete={() => setAction(null)}
                  onConfirmDelete={() => {
                    deleteCheckIn(clientId, row.checkIn.id);
                    setAction(null);
                  }}
                />
            ))}
          </View>
        ))
      ))}
    </View>
  </>;
}

type CheckInListItemProps = {
  row: CheckInRow;
  canEdit: boolean;
  confirmingDelete: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

function CheckInListItem({ row, canEdit, confirmingDelete, onEdit, onAskDelete, onCancelDelete, onConfirmDelete }: CheckInListItemProps) {
  const { checkIn, isLatest, weightChange, measurements } = row;
  const date = calendarDateLabel(checkIn.date);
  const weight = formatMeasurement(checkIn.weightKg, "kg");
  const change = weightChange === null ? "Starting check-in" : `${formatSignedMeasurement(weightChange, "kg")} since last check-in`;
  const description = `${date} check-in, ${weight}`;

  return <View style={styles.item}>
    <View style={styles.summary} accessible accessibilityLabel={`${isLatest ? "Latest check-in, " : ""}${date}, ${weight}, ${change}`}>
      <View style={[styles.dateChip, isLatest && styles.latest]}>
        <Text style={[styles.weekday, isLatest && styles.onBlue]}>{weekday.format(new Date(checkIn.date))}</Text>
        <Text style={[textStyles.metric, isLatest && styles.onBlue]}>{Number(checkIn.date.slice(-2))}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.weightRow}>
          <Text style={textStyles.metric}>{weight}</Text>
          {isLatest && <Text style={styles.badge}>Latest</Text>}
        </View>
        <Text style={textStyles.meta}>{change}</Text>
      </View>
    </View>
    {!!measurements.length && <View style={styles.readings}>
      {measurements.map(m => <View key={m.key} accessible style={styles.measurement}>
        <Text style={textStyles.meta}>{m.label}</Text>
        <Text style={textStyles.label}>{formatMeasurement(m.value, "cm")}{m.change !== null && ` (${formatSignedMeasurement(m.change, "cm")})`}</Text>
      </View>)}
    </View>}
    {!!checkIn.note && <Text style={textStyles.meta}>“{checkIn.note}”</Text>}
    {confirmingDelete ? <>
      <Text style={textStyles.label} accessibilityLiveRegion="polite">Delete the {weight} check-in for {date}? This can’t be undone.</Text>
      <ActionRow>
        <ActionButton label="Keep it" secondary onPress={onCancelDelete} />
        <ActionButton label="Delete" danger onPress={onConfirmDelete} />
      </ActionRow>
    </> : <ActionRow>
      <ActionButton label="Edit" secondary disabled={!canEdit} accessibilityLabel={`Edit ${description}`} onPress={onEdit} />
      <ActionButton label="Delete" secondary disabled={!canEdit} accessibilityLabel={`Delete ${description}`} onPress={onAskDelete} />
    </ActionRow>}
  </View>;
}

const styles = StyleSheet.create({
  quick: { marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  month: { marginTop: spacing.md, gap: spacing.sm },
  monthTitle: { ...textStyles.eyebrow, textTransform: "uppercase" },
  item: { paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: spacing.sm },
  summary: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm + spacing.xs },
  dateChip: { alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceMuted, borderRadius: radii.control,
    minWidth: layout.minTouchTarget, padding: spacing.xs },
  latest: { backgroundColor: colors.primaryDark },
  weekday: { ...textStyles.eyebrow, textTransform: "uppercase" },
  onBlue: { color: colors.surface },
  body: { flex: 1, gap: spacing.xs },
  weightRow: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  badge: { ...textStyles.label, color: colors.primaryDeep },
  readings: { borderRadius: radii.control, backgroundColor: colors.background, padding: spacing.sm, gap: spacing.xs },
  measurement: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs },
});
