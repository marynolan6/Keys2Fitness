import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, layout, radii, spacing, textStyles } from "@/theme";
import { findConversationVideo, formatVideoDate, type VideoSubmission } from "@/videoReviews/videoReview";
import { ChatVideoSheet } from "./ChatVideoSheet";
import type { MockMessage } from "./mockMessageCoachClient";

export function VideoMessageCard({ message, submissions, onReview }: { message: MockMessage; submissions: readonly VideoSubmission[]; onReview?: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const attachment = message.attachment;
  const review = attachment?.kind === "form-check" ? findConversationVideo(submissions, message.clientId, attachment.videoId) : undefined;
  const demo = attachment?.kind === "demo" ? attachment : undefined;
  const video = demo ?? review;
  if (!video) return <Text style={textStyles.meta}>Video unavailable in this conversation.</Text>;
  const status = !review ? "" : review.status === "pending" ? "Awaiting review" : onReview ? "Feedback sent" : "Feedback received";
  const caption = demo?.caption ?? review?.clientNote;
  const timestamp = `${formatVideoDate(message.createdAt)} · ${new Date(message.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  const own = message.senderType === (onReview ? "coach" : "client");
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={demo ? `Open coach demo: ${video.title}` : `${onReview ? "Review video" : "Open video and feedback"}: ${video.title}. ${status}`}
      accessibilityHint={`${timestamp}${caption ? `. ${caption}` : ""}`}
      onPress={() => { Keyboard.dismiss(); if (review && onReview) onReview(review.id); else setOpen(true); }}
      style={({ pressed }) => [styles.card, own && styles.own, pressed && styles.pressed]}>
      <Text style={textStyles.eyebrow}>{demo ? "Coach demo" : review?.isSample ? "Sample workout video" : "Workout video"}</Text>
      <Text style={textStyles.label}>{video.title}</Text>
      {!!caption && <Text style={textStyles.body}>{caption}</Text>}
      <Text style={textStyles.meta}>{status ? `${status} · ` : ""}{timestamp}</Text>
      <Text style={styles.link}>{demo ? "View demo" : onReview ? "Open review" : "View video and feedback"}</Text>
    </Pressable>
    {open && <ChatVideoSheet title={demo ? "Coach demo" : "Video and feedback"} name={video.title} uri={video.uri} backLabel="Back to conversation" onClose={() => setOpen(false)}>
      <Text style={textStyles.meta}>{message.sender} · {timestamp}{review?.isSample ? " · Sample clip" : ""}</Text>
      {!!caption && <Text style={textStyles.body}>{caption}</Text>}
      {review && <View style={styles.feedback}>
        <Text accessibilityRole="header" style={textStyles.label}>{status}</Text>
        <Text style={textStyles.body}>{review.status === "pending" ? "Your coach hasn't reviewed this video yet." : review.feedback?.trim() || "No feedback text available."}</Text>
        {review.reviewedAt && <Text style={textStyles.meta}>Coach Keys · {formatVideoDate(review.reviewedAt)}</Text>}
      </View>}
    </ChatVideoSheet>}
  </>;
}

const styles = StyleSheet.create({
  card: { alignSelf: "flex-start", maxWidth: "85%", minHeight: layout.minTouchTarget, marginBottom: spacing.md, padding: spacing.md,
    gap: spacing.xs, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radii.button, backgroundColor: colors.surface },
  own: { alignSelf: "flex-end", backgroundColor: colors.surfaceMuted },
  link: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  pressed: { backgroundColor: colors.border },
  feedback: { gap: spacing.sm },
});
