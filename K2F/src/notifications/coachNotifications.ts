import { useState, useCallback, useMemo } from "react";

import { mockMessages, isUnreadFor } from "@/messages/mockMessageCoachClient";
import type { VideoSubmission } from "@/videoReviews/videoReview";
import type { WorkoutActivity } from "@/workouts/workoutSessionService";

export type NotificationType = "message" | "video" | "activity";

export type NotificationTarget = {
  kind: "conversation" | "video" | "client";
  id: string;
};

export interface CoachNotification {
  id: string;
  type: NotificationType;
  clientId: string;
  clientName: string;
  title: string;
  body: string;
  createdAt: string | number;
  read: boolean;
  target: NotificationTarget;
}

function toMs(value: string | number): number {
  return typeof value === "number" ? value : Date.parse(value);
}

/**
 * Derives a unified, newest-first notification list from existing coach data
 * passed in by the caller (no duplicate data fetching): unread client messages,
 * pending videos awaiting review, and recent client workout activities.
 * Read state is session-only (never persisted).
 */
export function useCoachNotifications(args: {
  pending: readonly VideoSubmission[];
  activities: readonly WorkoutActivity[];
  activityStatus: "loading" | "ready" | "error";
}) {
  const { pending, activities, activityStatus } = args;
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const notifications = useMemo(() => {
    const items: CoachNotification[] = [];

    // Unread client-to-coach messages.
    mockMessages
      .filter((m) => m.senderType === "client" && isUnreadFor(m, "coach"))
      .forEach((m) => {
        const notificationId = `msg-${m.id}`;
        items.push({
          id: notificationId,
          type: "message",
          clientId: m.clientId,
          clientName: m.clientName,
          title: "New message",
          body: m.message,
          createdAt: m.createdAt,
          read: readIds.has(notificationId),
          target: { kind: "conversation", id: m.clientId },
        });
      });

    // Pending videos awaiting review.
    pending.forEach((v) => {
      const notificationId = `vid-${v.id}`;
      items.push({
        id: notificationId,
        type: "video",
        clientId: v.clientId,
        clientName: v.clientName,
        title: "Form check submitted",
        body: v.clientNote ?? "A video is waiting for your feedback.",
        createdAt: v.submittedAt,
        read: readIds.has(notificationId),
        target: { kind: "video", id: v.id },
      });
    });

    // Recent workout activities (only once loaded).
    if (activityStatus === "ready") {
      activities.forEach((a) => {
        const notificationId = `act-${a.id}`;
        items.push({
          id: notificationId,
          type: "activity",
          clientId: a.clientId,
          clientName: a.clientName,
          title: "Workout activity",
          body: `${a.workoutName} ${a.workoutStatus === "ended-early" ? "ended early" : "completed"}`,
          createdAt: a.completedAt,
          read: readIds.has(notificationId),
          target: { kind: "client", id: a.clientId },
        });
      });
    }

    return items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  }, [pending, activities, activityStatus, readIds]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  return { notifications, unreadCount, markRead };
}
