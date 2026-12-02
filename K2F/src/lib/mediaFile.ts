export type PickedMedia = { id: string; name: string; uri: string };

export function isSupportedVideo(file: { name: string; uri: string; mimeType?: string; size?: number }) {
  const mime = file.mimeType?.toLowerCase();
  return !!file.uri.trim() && !!file.name.trim() && file.size !== 0 && (mime === "video/mp4" ||
    ((!mime || mime === "application/octet-stream") && /\.mp4$/i.test(file.name)));
}
