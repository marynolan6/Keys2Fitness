import type { CoachClient } from "../clients/mockClients";
import type { PickedMedia } from "../lib/mediaFile";
import { completeReview, type VideoRef, type VideoSubmission } from "../videoReviews/videoReview";
import { isUnreadFor, type MessageViewer, type MockMessage } from "./mockMessageCoachClient";

function videoMessage(video: VideoSubmission, unread: boolean): MockMessage {
  return { id: `message-${video.id}`, attachment: { kind: "form-check", videoId: video.id }, clientId: video.clientId, clientName: video.clientName,
    sender: video.clientName, senderType: "client", createdAt: video.submittedAt,
    message: `Video: ${video.title}${video.clientNote ? ` · ${video.clientNote}` : ""}`, ...(unread && { unreadFor: "coach" }) };
}

// One publication links the thread entry and the review. Both roles read the same video and feedback.
export function createConversationRepository(texts: readonly MockMessage[], initialVideos: readonly VideoSubmission[]) {
  let messages: readonly MockMessage[] = [...texts, ...initialVideos.map((video) => videoMessage(video, false))];
  let videos = initialVideos;
  const listeners = new Set<() => void>();
  const publish = () => listeners.forEach((listener) => listener());
  return {
    getMessages: () => messages,
    getVideos: () => videos,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    addMessage(message: MockMessage) { messages = [...messages, message]; publish(); },
    markThreadRead(clientId: string, viewer: MessageViewer, viewed?: ReadonlySet<string>) {
      const unread = (m: MockMessage) => m.clientId === clientId && isUnreadFor(m, viewer) && (!viewed || viewed.has(m.id));
      if (messages.some(unread)) { messages = messages.map((m) => unread(m) ? { ...m, read: true } : m); publish(); }
    },
    sendVideo(client: Pick<CoachClient, "id" | "name">, senderType: MessageViewer, file: PickedMedia, caption: string, sentAt: Date) {
      const id = `message-${file.id}`;
      if (messages.some((m) => m.id === id)) return;
      const text = caption.trim(), date = sentAt.toISOString();
      if (senderType === "coach") {
        messages = [...messages, { id, clientId: client.id, clientName: client.name, sender: "Coach Keys", senderType, unreadFor: "client",
          createdAt: date, message: `Demo: ${file.name}${text ? ` · ${text}` : ""}`,
          attachment: { kind: "demo", title: file.name, uri: file.uri, caption: text } }];
      } else {
        const video: VideoSubmission = { id: file.id, clientId: client.id, clientName: client.name, uri: file.uri,
          title: file.name, clientNote: text || undefined, isSample: false, submittedAt: date, status: "pending" };
        videos = [...videos, video];
        messages = [...messages, videoMessage(video, true)];
      }
      publish();
    },
    review(ref: VideoRef, feedback: string, when: Date) {
      const result = completeReview(videos, ref, feedback, when);
      if (result.ok) { videos = result.submissions; publish(); }
      return result;
    },
  };
}
