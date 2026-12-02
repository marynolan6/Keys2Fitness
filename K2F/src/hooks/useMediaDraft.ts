import { getDocumentAsync, type DocumentPickerAsset } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import type { PickedMedia } from "@/lib/mediaFile";

function releaseDraft(uri?: string) {
  if (!uri) return;
  if (uri.startsWith("blob:")) { URL.revokeObjectURL(uri); return; }
  // Only discard the picker-created cache copy, never the user's original file.
  if (Platform.OS === "ios" && uri.startsWith(`${Paths.cache.uri.replace(/\/$/, "")}/DocumentPicker/`)) {
    try { new File(uri).delete(); } catch { /* The OS may already have evicted the copy. */ }
  }
}

export function useMediaDraft(type: string | string[], validate: (asset: DocumentPickerAsset) => string | undefined | Promise<string | undefined>) {
  const [file, setFile] = useState<PickedMedia | null>(null);
  const [error, setError] = useState("");
  const request = useRef(0), ownedUri = useRef<string | undefined>(undefined);
  useEffect(() => () => { request.current++; releaseDraft(ownedUri.current); }, []);

  async function choose() {
    const ticket = ++request.current;
    setError("");
    let incoming: string | undefined;
    try {
      // Android's document provider grants access to the selected content URI for this session.
      const result = await getDocumentAsync({ type, multiple: false, copyToCacheDirectory: Platform.OS === "ios", base64: false });
      const asset = result.assets?.[0];
      if (!asset) return;
      incoming = asset.uri;
      if (ticket !== request.current) return;
      const reason = await validate(asset);
      if (ticket !== request.current) return;
      if (reason) { setError(reason); return; }
      releaseDraft(ownedUri.current);
      ownedUri.current = incoming; incoming = undefined;
      setFile({ id: `media-${Date.now()}-${Math.random()}`, name: asset.name.trim(), uri: asset.uri });
    } catch { if (ticket === request.current) setError("Could not read the file. Choose it again or try another file."); }
    finally { releaseDraft(incoming); }
  }
  function clear(keepFile: boolean) {
    request.current++;
    if (!keepFile) releaseDraft(ownedUri.current);
    ownedUri.current = undefined; setFile(null); setError("");
  }
  return { file, error, choose, discard: () => clear(false), accept: () => clear(true) };
}
