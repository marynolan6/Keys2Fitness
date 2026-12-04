import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { isUnreadFor, type MockMessage } from "./mockMessageCoachClient";
import { markThreadRead } from "./messageStore";
import { createReadMarkerStore } from "./readMarkers";

const markers = createReadMarkerStore(AsyncStorage);

const keyFor = (id: string) => `client-${id}-read-messages-test-2`; // Keep the original Spencer key.

export function useRestoreClientReadMarkers(clientId?: string) {
  useEffect(() => {
    if (clientId) markers.load(keyFor(clientId)).then((ids) => markThreadRead(clientId, "client", ids),
      () => console.warn("Message read markers could not be loaded."));
  }, [clientId]);
}

export function useFirstUnreadIndex(messages: MockMessage[], clientId: string) {
  const [read, setRead] = useState<Set<string> | null>(null);
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useFocusEffect(useCallback(() => {
    let focused = true;
    setRead(null);
    const storageKey = keyFor(clientId);
    markers.load(storageKey).then(
      (ids) => { if (focused) setRead(ids); },
      () => { if (focused) setRead(null); },
    );
    return () => {
      focused = false;
      const viewed = messagesRef.current.filter((message) => isUnreadFor(message, "client")).map((message) => message.id);
      markers.markViewed(storageKey, viewed).then(() => markThreadRead(clientId, "client", new Set(viewed)),
        () => console.warn("Message read markers could not be saved."));
    };
  }, [clientId]));

  return read ? messages.findIndex((message) => isUnreadFor(message, "client") && !read.has(message.id)) : -1;
}
