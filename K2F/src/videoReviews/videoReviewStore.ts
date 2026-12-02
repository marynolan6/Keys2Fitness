import { useSyncExternalStore } from "react";

import { conversations } from "../messages/messageStore";
import { splitByStatus, type VideoRef, type VideoSubmission } from "./videoReview";

export function useVideoSubmissions(): readonly VideoSubmission[] {
  return useSyncExternalStore(conversations.subscribe, conversations.getVideos, conversations.getVideos);
}

export function useVideoReviewQueue() {
  return splitByStatus(useVideoSubmissions());
}

export function submitVideoReview(ref: VideoRef, feedback: string) {
  return conversations.review(ref, feedback, new Date());
}
