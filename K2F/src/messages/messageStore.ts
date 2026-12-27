import { useSyncExternalStore } from "react";

import { mockVideoSubmissions } from "../videoReviews/mockVideoSubmissions";
import { createConversationRepository } from "./conversationRepository";
import { isUnreadFor, mockMessages, type MockMessage } from "./mockMessageCoachClient";

export const conversations = createConversationRepository(mockMessages, mockVideoSubmissions);
export const { getMessages, addMessage, markThreadRead } = conversations;

export function useMessages() {
  return useSyncExternalStore(conversations.subscribe, getMessages, getMessages);
}

export function getThreadMessages(snapshot: readonly MockMessage[], clientId: string) {
  return snapshot.filter((message) => message.clientId === clientId)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

// Imported videos and text messages can arrive out of order. Equal times use the last addition.
export function coachInboxSummaries(messages: readonly MockMessage[]) {
  const summaries = new Map<string, { latest: MockMessage; unread: number }>();
  for (const message of messages) {
    const { clientId } = message;
    let summary = summaries.get(clientId);
    if (!summary) {
      summary = { latest: message, unread: 0 };
      summaries.set(clientId, summary);
    } else if (Date.parse(message.createdAt) >= Date.parse(summary.latest.createdAt)) {
      summary.latest = message;
    }
    if (isUnreadFor(message, "coach")) summary.unread++;
  }
  return summaries;
}
