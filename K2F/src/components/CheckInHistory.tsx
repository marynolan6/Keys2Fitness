import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  buildCheckInRows,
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
import { addCheckIn, deleteCheckIn, updateCheckIn, useCheckIns } from "@/checkins/checkInStore";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { CheckInForm } from "@/components/CheckInForm";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";
import { GoalNoDataNotice } from "@/components/GoalStatusBanner";
import { formatMeasurement, formatShortGoalDate, formatSignedMeasurement } from "@/goals/goal";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";

const COLLAPSED_COUNT = 4;

// Keep the editor above the chart: a new date can change the chart's height during confirmation.
export function QuickCheckIn() {
  const [adding, setAdding] = useState(false);
  return <View style={styles.quick}>
    {adding ? <NewCheckIn close={() => setAdding(false)} /> : <ActionButton label="Add check-in" onPress={() => setAdding(true)} />}
  </View>;
}

function NewCheckIn({ close }: { close: () => void }) {
  const { saved, confirmSave } = useSaveConfirmation(close);
  const today = localDateString();
  return <CheckInForm initialDraft={emptyCheckInDraft(today)} today={today} isEditing={false} saved={saved}
    onSave={values => { addCheckIn(sampleCheckInFromValues(values)); confirmSave(); }} onCancel={close} />;
}

// Only one thing at a time: adding a check-in, or editing / confirming deletion of one row.
type RowAction = { kind: "add" } | { id: string; kind: "edit" | "confirm-delete" } | null;

export function CheckInHistory() {
  const checkIns = useCheckIns();
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<RowAction>(null);
  const { saved, confirmSave } = useSaveConfirmation(() => setAction(null));
  const rows = buildCheckInRows(checkIns);
  // A new weigh-in on Progress can push an open Profile editor past the collapsed limit.
  const activeRow = action && action.kind !== "add" ? rows.findIndex(row => row.checkIn.id === action.id) : -1;
  const visibleRows = expanded ? rows : rows.slice(0, Math.max(COLLAPSED_COUNT, activeRow + 1));
  const months = groupCheckInsByMonth(visibleRows);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={textStyles.section} accessibilityRole="header">
          Check-in history
        </Text>
        {!action && (
          <ActionButton inline label="Add check-in" onPress={() => setAction({ kind: "add" })} />
        )}
      </View>
      <Text style={textStyles.meta}>
        {rows.length === 0
          ? "Your progress check-ins"
          : `${rows.length} check-in${rows.length === 1 ? "" : "s"} · newest first`}
      </Text>

      {action?.kind === "add" && <NewCheckIn close={() => setAction(null)} />}

      {rows.length === 0 ? (
        <GoalNoDataNotice
          title="No check-ins yet"
          body="Each time you or your coach record a check-in, it will be listed here with your weight and measurements."
        />
      ) : (
        months.map((month) => (
          <View key={month.title} style={styles.month}>
            <Text style={styles.monthTitle}>{month.title}</Text>
            {month.rows.map((row) =>
              action?.kind === "edit" && action.id === row.checkIn.id ? (
                <CheckInForm
                  key={row.checkIn.id}
                  initialDraft={draftFromSampleCheckIn(row.checkIn)}
                  today={localDateString()}
                  isEditing
                  saved={saved}
                  onSave={(values) => {
                    updateCheckIn(applyToSampleCheckIn(row.checkIn, values));
                    confirmSave();
                  }}
                  onCancel={() => setAction(null)}
                />
              ) : (
                <CheckInListItem
                  key={row.checkIn.id}
                  row={row}
                  canEdit={!action}
                  confirmingDelete={action?.kind === "confirm-delete" && action.id === row.checkIn.id}
                  onEdit={() => setAction({ id: row.checkIn.id, kind: "edit" })}
                  onAskDelete={() => setAction({ id: row.checkIn.id, kind: "confirm-delete" })}
                  onCancelDelete={() => setAction(null)}
                  onConfirmDelete={() => {
                    deleteCheckIn(row.checkIn.id);
                    setAction(null);
                  }}
                />
              ),
            )}
          </View>
        ))
      )}

      {!action && rows.length > COLLAPSED_COUNT && (
        <ActionButton label={expanded ? "Show fewer" : `Show all ${rows.length} check-ins`} secondary expanded={expanded}
          onPress={() => setExpanded(!expanded)} style={styles.month} />
      )}
    </View>
  );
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
    padding: spacing.lg,
  },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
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
    height: CHIP_SIZE,
    justifyContent: "center",
    width: CHIP_SIZE,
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
