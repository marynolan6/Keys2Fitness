import type { PickedMedia } from "../lib/mediaFile";
import { isCalendarDate } from "../utils/calendarDate";

export const PHOTO_LIMIT_MIB = 10;
export type ProgressPhoto = PickedMedia & { date: string };
const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];

export function photoFileError(name: string, mimeType: string | undefined, size: number, header: Uint8Array): string | undefined {
  if (!Number.isSafeInteger(size) || size <= 0) return "This photo is empty or unreadable. Choose another file.";
  if (size > PHOTO_LIMIT_MIB * 1024 * 1024) return `Choose a photo of ${PHOTO_LIMIT_MIB} MiB or less.`;
  const mime = mimeType?.toLowerCase();
  const ext = name.trim().match(/\.([^.]+)$/)?.[1].toLowerCase();
  const actual = pngHeader.every((byte, i) => header[i] === byte) ? "image/png"
    : header[0] === 255 && header[1] === 216 && header[2] === 255 ? "image/jpeg" : undefined;
  if (!name.trim() || !actual || (mime && mime !== "application/octet-stream" && mime !== actual) ||
    (ext && !(actual === "image/png" ? ext === "png" : ext === "jpg" || ext === "jpeg"))) return "Choose a JPG or PNG image.";
}

export function createPhotoGallery() {
  const byClient = new Map<string, readonly ProgressPhoto[]>();
  const empty: readonly ProgressPhoto[] = [];
  const listeners = new Set<() => void>();
  const get = (clientId: string) => byClient.get(clientId) ?? empty;
  return {
    get,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    save(clientId: string, photo: ProgressPhoto) {
      if (!clientId || !isCalendarDate(photo.date)) throw new Error("Choose a client and a valid photo date.");
      const previous = get(clientId);
      if (previous.some((p) => p.id === photo.id)) return;
      // Stable sort keeps the most recently added photo first when two dates match.
      byClient.set(clientId, [photo, ...previous].sort((a, b) => b.date.localeCompare(a.date)));
      listeners.forEach((notify) => notify());
    },
  };
}

export const photoGallery = createPhotoGallery();

export function togglePhoto(selected: readonly string[], id: string): readonly string[] {
  if (selected.includes(id)) return selected.filter((item) => item !== id);
  return selected.length < 2 ? [...selected, id] : selected;
}
