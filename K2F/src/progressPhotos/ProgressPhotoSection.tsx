import { useState, useSyncExternalStore } from "react";
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import type { CoachClient } from "@/clients/mockClients";
import { ActionButton } from "@/components/ActionButton";
import { BackButton } from "@/components/BackButton";
import { MediaSheet } from "@/components/MediaSheet";
import { CalendarDayPicker } from "@/components/WorkoutDateField";
import { useMediaDraft } from "@/hooks/useMediaDraft";
import type { PickedMedia } from "@/lib/mediaFile";
import { colors, isCompactLayout, layout, radii, spacing, textStyles } from "@/theme";
import { calendarDateLabel, localDateString } from "@/utils/calendarDate";
import { PHOTO_LIMIT_MIB, photoGallery, togglePhoto, type ProgressPhoto } from "./progressPhotos";
import { validatePickedPhoto } from "./validatePickedPhoto";

const formats = ["image/jpeg", "image/png"];

export function ProgressPhotoSection({ client, loading }: { client?: CoachClient; loading: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  return <View style={[styles.card, isCompactLayout(width, fontScale) && styles.compactCard]}>
    <Text accessibilityRole="header" style={textStyles.section}>Progress photos</Text>
    {client ? <ClientGallery key={client.id} client={client} /> : <Text style={textStyles.meta}>
      {loading ? "Loading demo client…" : "The photo gallery is unavailable for this client."}
    </Text>}
  </View>;
}

function ClientGallery({ client }: { client: CoachClient }) {
  const getPhotos = () => photoGallery.get(client.id);
  const photos = useSyncExternalStore(photoGallery.subscribe, getPhotos, getPhotos);
  const draft = useMediaDraft(formats, validatePickedPhoto);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [comparing, setComparing] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const pair = photos.filter((p) => selected.includes(p.id)).reverse();

  return <>
    <Text style={textStyles.meta}>Demo gallery for {client.name} · this session only</Text>
    <ActionButton label="Add progress photo" onPress={draft.choose} />
    <Text style={textStyles.meta}>JPG or PNG · up to {PHOTO_LIMIT_MIB} MiB per photo</Text>
    {!draft.file && !!draft.error && <Text accessibilityRole="alert" style={styles.error}>{draft.error}</Text>}
    {photos.length === 0 ? <Text style={textStyles.body}>No progress photos yet.</Text> : <>
      <Text accessibilityRole="header" style={textStyles.label}>Gallery · newest first</Text>
      <Text accessibilityLiveRegion="polite" style={textStyles.meta}>{photos.length === 1 ? "Add a second photo to compare." :
        selected.length === 2 ? "Two photos selected. Deselect one to change the pair." : `Select two photos to compare (${selected.length} of 2).`}</Text>
      <View style={styles.grid}>{photos.map((photo) => {
        const checked = selected.includes(photo.id), disabled = !checked && selected.length === 2;
        const day = calendarDateLabel(photo.date);
        return <Pressable key={photo.id} accessibilityRole="checkbox" aria-checked={checked} disabled={disabled}
          accessibilityLabel={`${checked ? "Deselect" : "Select"} ${photo.name}, ${day}`} onPress={() => setSelected((ids) => togglePhoto(ids, photo.id))}
          style={({ pressed }) => [styles.tile, compact ? styles.compactTile : styles.gridTile, checked && styles.checked, pressed && styles.pressed]}>
          <PhotoImage photo={photo} style={compact ? styles.thumb : styles.gridImage} />
          <View style={styles.tileText}>
            <Text style={textStyles.label}>{day}</Text><Text numberOfLines={2} style={textStyles.meta}>{photo.name}</Text>
            <Text style={disabled ? textStyles.meta : styles.select}>{checked ? "✓ Selected" : disabled ? "Not selected" : "Select"}</Text>
          </View>
        </Pressable>;
      })}</View>
      <ActionButton label="Compare photos" disabled={pair.length !== 2} onPress={() => setComparing(true)} />
    </>}
    {draft.file && <PhotoPreview key={draft.file.id} file={draft.file} clientName={client.name} error={draft.error}
      onReplace={draft.choose} onCancel={draft.discard} onSave={(photo) => { photoGallery.save(client.id, photo); draft.accept(); }} />}
    {comparing && pair.length === 2 && <MediaSheet title="Photo comparison" onClose={() => setComparing(false)}
      footer={<BackButton accessibilityLabel="Back to photo gallery" onPress={() => setComparing(false)} />}>
      <Text style={textStyles.meta}>{client.name} · in date order</Text>
      <View style={styles.pair}>{pair.map((photo, index) => <View key={photo.id} style={styles.column}>
        <Text style={textStyles.label}>{pair[0].date === pair[1].date ? `Photo ${index + 1}` : index === 0 ? "Earlier" : "Later"}</Text>
        <PhotoImage photo={photo} style={styles.comparisonImage} />
        <Text style={textStyles.label}>{calendarDateLabel(photo.date)}</Text><Text style={textStyles.meta}>{photo.name}</Text>
      </View>)}</View>
    </MediaSheet>}
  </>;
}

function PhotoPreview({ file, clientName, error, onSave, onCancel, onReplace }: {
  file: PickedMedia; clientName: string; error: string; onSave: (photo: ProgressPhoto) => void; onCancel: () => void; onReplace: () => void;
}) {
  const [date, setDate] = useState(localDateString);
  const [ready, setReady] = useState(false);
  const future = date > localDateString();
  return <MediaSheet title="Photo preview" onClose={onCancel} footer={<View style={styles.actions}>
    <ActionButton label="Save photo" disabled={!ready || future} onPress={() => { if (ready && !future) onSave({ ...file, date }); }} />
    <ActionButton label="Cancel" secondary onPress={onCancel} />
  </View>}>
    <Text style={textStyles.meta}>Not saved · {clientName}</Text>
    <PhotoImage photo={file} style={styles.previewImage} onReady={setReady} />
    <Text style={textStyles.label}>{file.name}</Text>
    <Text accessibilityLiveRegion="polite" style={textStyles.body}>Photo date: {calendarDateLabel(date)}</Text>
    <CalendarDayPicker value={date} onChange={setDate} />
    {future && <Text accessibilityRole="alert" style={styles.error}>Choose today or an earlier date.</Text>}
    <ActionButton label="Choose a different photo" secondary onPress={onReplace} />
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </MediaSheet>;
}

function PhotoImage({ photo, style, onReady }: { photo: PickedMedia; style: StyleProp<ViewStyle>; onReady?: (ready: boolean) => void }) {
  const [failed, setFailed] = useState(false);
  return <View style={[styles.frame, style]}>
    {failed ? <Text accessibilityRole="alert" style={textStyles.meta}>Photo unavailable.</Text> :
      <Image source={{ uri: photo.uri }} resizeMode="contain" style={StyleSheet.absoluteFill} accessible accessibilityLabel={`Photo: ${photo.name}`}
        onLoad={() => onReady?.(true)} onError={() => { setFailed(true); onReady?.(false); }} />}
  </View>;
}

const styles = StyleSheet.create({
  card: { alignSelf: "stretch", padding: spacing.lg, gap: spacing.sm, marginBottom: spacing.md, backgroundColor: colors.surface, borderRadius: radii.card },
  compactCard: { padding: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm },
  tile: { minHeight: layout.minTouchTarget, gap: spacing.sm, padding: spacing.sm, borderRadius: radii.control, borderWidth: 1, borderColor: colors.controlBorder },
  compactTile: { width: "100%", flexDirection: "row", alignItems: "center" }, gridTile: { width: "48%" },
  tileText: { flex: 1, minWidth: 0, gap: spacing.xs }, checked: { backgroundColor: colors.surfaceMuted, borderColor: colors.primaryDeep },
  pressed: { backgroundColor: colors.border }, select: { ...textStyles.label, color: colors.primaryDeep },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }, pair: { flexDirection: "row", gap: spacing.sm },
  column: { flex: 1, minWidth: 0, gap: spacing.sm }, frame: { overflow: "hidden", justifyContent: "center", backgroundColor: colors.backgroundMiddle, borderRadius: radii.control },
  thumb: { width: layout.minTouchTarget + spacing.lg, aspectRatio: 1 }, gridImage: { width: "100%", aspectRatio: 1.5 },
  comparisonImage: { width: "100%", aspectRatio: 3 / 4 }, previewImage: { width: "100%", aspectRatio: 4 / 3 },
  error: { ...textStyles.meta, color: colors.danger },
});
