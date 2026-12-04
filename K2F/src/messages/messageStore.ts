import { useSyncExternalStore } from "react";

import { mockVideoSubmissions } from "../videoReviews/mockVideoSubmissions";
import { createConversationRepository } from "./conversationRepository";
import { mockMessages, type MockMessage } from "./mockMessageCoachClient";

export const conversations = createConversationRepository(mockMessages, mockVideoSubmissions);
export const { getMessages, addMessage, markThreadRead } = conversations;

export function useMessages() {
  return useSyncExternalStore(conversations.subscribe, getMessages, getMessages);
}

export function getThreadMessages(snapshot: readonly MockMessage[], clientId: string) {
  return snapshot.filter((message) => message.clientId === clientId)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}
