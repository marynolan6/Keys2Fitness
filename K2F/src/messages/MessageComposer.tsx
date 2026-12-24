import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Keyboard, StyleSheet, Text, TextInput, View } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { PulsePressable } from "@/components/PulsePressable";
import type { CoachClient } from "@/clients/mockClients";
import { colors, layout, radii, spacing, textStyles, typography } from "@/theme";
import { cardSurface } from "@/surfaces";
import { ChatVideoSheet } from "./ChatVideoSheet";
import { isSupportedVideo } from "@/lib/mediaFile";
import { useMediaDraft } from "@/hooks/useMediaDraft";
import { conversations } from "./messageStore";
import type { MessageViewer } from "./mockMessageCoachClient";

export function MessageComposer({ client, role, onSent }: { client: Pick<CoachClient, "id" | "name">; role: MessageViewer; onSent?: () => void }) {
  const coach = role === "coach";
  const videoLabel = coach ? "demo video" : "workout video";
  const [message, setMessage] = useState("");
  const { file: video, error, choose, discard, accept } = useMediaDraft("video/mp4", (file) => isSupportedVideo(file) ? undefined : "Choose a non-empty MP4 video.");
  const [preview, setPreview] = useState(false);
  function chooseVideo() { Keyboard.dismiss(); void choose(); }
  function send() {
    const text = message.trim();
    if (!video && !text) return;
    const now = new Date();
    if (video) {
      conversations.sendVideo(client, role, video, text, now);
    } else {
      conversations.addMessage({ id: `${role}-${client.id}-${now.getTime()}`, clientId: client.id, clientName: client.name,
        message: text, createdAt: now.toISOString(), sender: coach ? "Coach Keys" : client.name, senderType: role, unreadFor: coach ? "client" : "coach" });
    }
    accept(); setMessage(""); setPreview(false); onSent?.();
  }

  return (
    <View style={styles.container}>
      {video && <PulsePressable accessibilityLabel={`Preview selected video ${video.name}`}
        onPress={() => { Keyboard.dismiss(); setPreview(true); }} style={styles.attachment}>
        <Text numberOfLines={1} style={textStyles.label}>{video.name}</Text><Text numberOfLines={1} style={styles.link}>Preview video · Not sent</Text>
      </PulsePressable>}
      {!!error && !preview && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <View style={styles.row}>
        <PulsePressable accessibilityLabel={`${video ? "Replace" : "Attach"} ${videoLabel}`}
          accessibilityHint="Choose an MP4 file" onPress={chooseVideo} style={styles.attachButton}>
          <SymbolView name={{ ios: "paperclip", android: "attach_file", web: "attach_file" }} size={spacing.lg} tintColor={colors.primaryDeep} accessible={false} aria-hidden />
        </PulsePressable>
        <TextInput value={message} onChangeText={setMessage} placeholder={video ? "Add a caption…" : coach ? `Message ${client.name}…` : "Write a message..."}
          placeholderTextColor={colors.textMuted} accessibilityLabel={coach ? "Message to client" : "Message"} maxLength={coach ? 1000 : undefined}
          submitBehavior="newline" showSoftInputOnFocus multiline style={styles.input} />
        <ActionButton inline label="Send" accessibilityLabel={video ? `Send ${videoLabel}` : coach ? "Send message" : "Send"} disabled={!video && !message.trim()} onPress={send} />
      </View>
      {preview && video && <ChatVideoSheet title="Attachment preview" name={video.name} uri={video.uri} backLabel="Back to message draft" onClose={() => setPreview(false)}>
        <Text style={textStyles.meta}>Not sent. Send adds this video to {coach ? `${client.name}'s conversation` : "the conversation"} on this device.</Text>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <ActionButton secondary label="Replace video" onPress={chooseVideo} />
        <ActionButton secondary label="Remove video" onPress={() => { discard(); setPreview(false); }} />
      </ChatVideoSheet>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...cardSurface,
    gap: spacing.sm,
    padding: spacing.sm,
  },
  row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  attachButton: { minWidth: layout.minTouchTarget, minHeight: layout.minTouchTarget, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radii.control, backgroundColor: colors.surface },
  attachment: { minHeight: layout.minTouchTarget, justifyContent: "center", paddingHorizontal: spacing.sm, borderRadius: radii.control },
  link: { ...textStyles.meta, color: colors.primaryDeep, textDecorationLine: "underline" },
  error: { ...textStyles.meta, color: colors.danger },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.control,
    color: colors.text,
    flex: 1,
    fontSize: typography.body,
    maxHeight: 100,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
