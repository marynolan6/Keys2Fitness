import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  buildCheckInRows,
  type CheckIn,
  CheckInRow,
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
import { formatMeasurement, formatShortGoalDate, formatSignedMeasurement } from "@/goals/goal";
import { colors, layout, radii, spacing, typography } from "@/theme";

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
            <Text style={styles.monthTitle}>{month.title}</Text>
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

function CheckInListItem({ row, canEdit, confirmingDelete, onEdit, onAskDelete, onCancelDelete, onConfirmDelete }: CheckInListItemProps) {
  const { checkIn, isLatest, isFirst, weightChange, measurements } = row;
  const [year, month, day] = checkIn.date.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).toLocaleDateString("en-US", { weekday: "short" });

  const changeText =
    weightChange === null
      ? "Starting check-in"
      : `${formatSignedMeasurement(weightChange, "kg")} since last check-in`;

  return (
    <View style={[styles.itemCard, isLatest && styles.itemLatest]}>
      <View
        style={styles.item}
        accessible
        accessibilityLabel={[
          `${isLatest ? "Latest check-in, " : ""}${formatShortGoalDate(checkIn.date)}`,
          `weight ${formatMeasurement(checkIn.weightKg, "kg")}`,
          changeText,
          ...measurements.map((m) => `${m.label} ${formatMeasurement(m.value, "cm")}`),
          checkIn.note,
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <View style={[styles.dateChip, isLatest && styles.dateChipLatest]}>
          <Text style={[styles.dateWeekday, isLatest && styles.dateTextLatest]}>{weekday}</Text>
          <Text style={[styles.dateDay, isLatest && styles.dateTextLatest]}>{day}</Text>
        </View>

        <View style={styles.itemBody}>
          <View style={styles.weightRow}>
            <Text style={styles.weight}>{formatMeasurement(checkIn.weightKg, "kg")}</Text>
            {isLatest && (
              <View style={styles.latestBadge}>
                <Text style={styles.latestBadgeText}>Latest</Text>
              </View>
            )}
          </View>
          <Text style={[styles.change, isFirst && styles.changeFirst]}>{changeText}</Text>

          {measurements.length > 0 && (
            <Text style={styles.measurements}>
              {measurements
                .map(
                  (m) =>
                    `${m.label} ${formatMeasurement(m.value, "cm")}${
                      m.change === null ? "" : ` (${formatSignedMeasurement(m.change, "cm")})`
                    }`,
                )
                .join(" · ")}
            </Text>
          )}

          {checkIn.note && <Text style={styles.note}>“{checkIn.note}”</Text>}
        </View>
      </View>

      {confirmingDelete ? (
        <View style={styles.confirm} accessibilityLiveRegion="polite">
          <Text style={styles.confirmText}>Delete the {formatShortGoalDate(checkIn.date)} check-in? This can’t be undone.</Text>
          <ActionRow>
            <ActionButton label="Keep it" secondary onPress={onCancelDelete} />
            <ActionButton label="Delete" danger onPress={onConfirmDelete} />
          </ActionRow>
        </View>
      ) : canEdit && (
        <ActionRow>
          <ActionButton label="Edit" secondary accessibilityLabel={`Edit ${formatShortGoalDate(checkIn.date)} check-in`} onPress={onEdit} />
          <ActionButton label="Delete" secondary accessibilityLabel={`Delete ${formatShortGoalDate(checkIn.date)} check-in`} onPress={onAskDelete} />
        </ActionRow>
      )}
    </View>
  );
}

const CHIP_SIZE = layout.minTouchTarget;

const styles = StyleSheet.create({
  quick: { marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  month: {
    marginTop: spacing.md,
  },
  monthTitle: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: spacing.xs,
    textTransform: "uppercase",
  },
  itemCard: {
    borderRadius: radii.control,
    paddingBottom: spacing.sm,
  },
  item: {
    flexDirection: "row",
    gap: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm + spacing.xs,
  },
  itemLatest: {
    backgroundColor: colors.surfaceMuted,
  },
  dateChip: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    minHeight: CHIP_SIZE,
    justifyContent: "center",
    minWidth: CHIP_SIZE,
  },
  dateChipLatest: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  dateWeekday: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dateDay: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  dateTextLatest: {
    color: colors.surface,
  },
  itemBody: {
    flex: 1,
  },
  weightRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  weight: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "700",
  },
  latestBadge: {
    backgroundColor: colors.primaryDark,
    borderRadius: radii.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  latestBadgeText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: "700",
  },
  change: {
    color: colors.textMuted,
    fontSize: typography.label,
    marginTop: 2,
  },
  changeFirst: {
    fontStyle: "italic",
  },
  measurements: {
    color: colors.text,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  note: {
    color: colors.textMuted,
    fontSize: 13,
    fontStyle: "italic",
    marginTop: spacing.xs,
  },
  confirm: {
    gap: spacing.sm,
  },
  confirmText: {
    color: colors.text,
    fontSize: typography.label,
    fontWeight: "600",
    paddingHorizontal: spacing.sm,
  },
});
