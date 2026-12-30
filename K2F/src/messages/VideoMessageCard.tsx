import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Keyboard, StyleSheet, Text, View } from "react-native";
import { PopCard } from "@/components/Motion";
import { PulsePressable } from "@/components/PulsePressable";
import { actionColors, colors, layout, radii, spacing, textStyles } from "@/theme";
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
    {/* Animate only the card, never the video sheet or video playback itself. */}
    <PopCard>{() => <PulsePressable accessibilityLabel={demo ? `Open coach demo: ${video.title}` : `${onReview ? "Review video" : "Open video and feedback"}: ${video.title}. ${status}`}
      accessibilityHint={`${timestamp}${caption ? `. ${caption}` : ""}`}
      onPress={() => { Keyboard.dismiss(); if (review && onReview) onReview(review.id); else setOpen(true); }}
      style={[styles.card, own && styles.own]}>
      <View style={styles.heading}>
        <View style={styles.playTile}>
          <SymbolView name={{ ios: "play.fill", android: "play_arrow", web: "play_arrow" }}
            size={spacing.lg} tintColor={actionColors.primary.ink} accessible={false} aria-hidden />
        </View>
        <View style={styles.title}>
          <Text style={textStyles.eyebrow}>{demo ? "Coach demo" : review?.isSample ? "Sample workout video" : "Workout video"}</Text>
          <Text style={textStyles.label}>{video.title}</Text>
        </View>
      </View>
      {!!caption && <Text style={textStyles.body}>{caption}</Text>}
      {!!status && <Text style={[styles.status, review?.status !== "pending" && styles.reviewed]}>{status}</Text>}
      <Text style={textStyles.meta}>{timestamp}</Text>
      <Text style={styles.link}>{demo ? "View demo" : onReview ? "Open review" : "View video"}</Text>
    </PulsePressable>}</PopCard>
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
  card: { alignSelf: "flex-start", maxWidth: "90%", minHeight: layout.minTouchTarget, marginBottom: spacing.md, padding: spacing.md,
    gap: spacing.sm, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radii.card,
    borderBottomLeftRadius: radii.control, backgroundColor: colors.surface },
  own: { alignSelf: "flex-end", backgroundColor: colors.surfaceMuted,
    borderBottomLeftRadius: radii.card, borderBottomRightRadius: radii.control },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  playTile: { width: layout.minTouchTarget, height: layout.minTouchTarget, borderRadius: radii.control,
    backgroundColor: actionColors.primary.fill, alignItems: "center", justifyContent: "center" },
  title: { flexShrink: 1, minWidth: 0, gap: spacing.xs },
  status: { ...textStyles.meta, color: colors.primaryDeep, fontWeight: "700", alignSelf: "flex-start",
    maxWidth: "100%", backgroundColor: colors.lake, borderRadius: radii.button,
    overflow: "hidden", paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  reviewed: { color: colors.achievedDeep, backgroundColor: colors.achievedMuted },
  link: { ...textStyles.label, color: colors.primaryDeep, textDecorationLine: "underline" },
  feedback: { gap: spacing.sm },
});
