import { useSyncExternalStore } from "react";

import { isUnreadFor, mockMessages, type MessageViewer, type MockMessage } from "./mockMessageCoachClient";

// Both local views start from the same sample threads. Replies reset on reload.
let messages: readonly MockMessage[] = mockMessages;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getMessages = () => messages;

export function useMessages() {
  return useSyncExternalStore(subscribe, getMessages, getMessages);
}

function publish(next: readonly MockMessage[]) {
  messages = next;
  listeners.forEach((listener) => listener());
}

export function getThreadMessages(snapshot: readonly MockMessage[], clientId: string) {
  return snapshot.filter((message) => message.clientId === clientId)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function markThreadRead(clientId: string, viewer: MessageViewer, viewed?: ReadonlySet<string>) {
  const unread = (m: MockMessage) => m.clientId === clientId && isUnreadFor(m, viewer) && (!viewed || viewed.has(m.id));
  if (messages.some(unread)) publish(messages.map((m) => unread(m) ? { ...m, read: true } : m));
}

export function addMessage(message: MockMessage) {
  publish([...messages, message]);
}
