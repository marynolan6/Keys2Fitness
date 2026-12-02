import type { DocumentPickerAsset } from "expo-document-picker";
import { File, FileMode } from "expo-file-system";
import { photoFileError } from "./progressPhotos";

export async function validatePickedPhoto(asset: DocumentPickerAsset) {
  if (asset.file) {
    const header = new Uint8Array(await asset.file.slice(0, 8).arrayBuffer());
    return photoFileError(asset.name, asset.mimeType, asset.file.size, header);
  }
  const handle = new File(asset.uri).open(FileMode.ReadOnly);
  try { return photoFileError(asset.name, asset.mimeType, handle.size ?? 0, await handle.readBytes(8)); }
  finally { handle.close(); }
}
