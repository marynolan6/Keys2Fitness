import { useSyncExternalStore } from "react";

import { coachMessages } from "./mockMessagesCoach";

type CoachMessage = Readonly<(typeof coachMessages)[number]>;

// The coach inbox and open thread share these sample messages until the app reloads.
let messages: readonly CoachMessage[] = coachMessages;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getCoachMessages = () => messages;

export function useCoachMessages() {
  return useSyncExternalStore(subscribe, getCoachMessages, getCoachMessages);
}

function publish(next: readonly CoachMessage[]) {
  messages = next;
  listeners.forEach((listener) => listener());
}

export function getThreadMessages(snapshot: readonly CoachMessage[], clientId: string) {
  return snapshot.filter((message) => message.clientId === clientId)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function markCoachThreadRead(clientId: string) {
  const unread = (m: CoachMessage) => m.clientId === clientId && !m.fromCoach && m.unread;
  if (messages.some(unread)) publish(messages.map((m) => unread(m) ? { ...m, unread: false } : m));
}

export function addCoachMessage(message: CoachMessage) {
  publish([...messages, message]);
}
