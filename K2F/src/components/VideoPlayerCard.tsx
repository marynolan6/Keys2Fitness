import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { ActionButton } from "@/components/ActionButton";
import { colors, radii, spacing, textStyles, typography } from "@/theme";

// Shared by the exercise demonstration video (K2F-71) and the coach video review (K2F-58)
type VideoPlayerCardProps = {
  uri: string;
  // Small label above the video, e.g. "VIDEO · BENCH PRESS"
  eyebrow: string;
  // What screen readers call the video, e.g. "demonstration video for Bench Press"
  videoName: string;
  caption?: string;
};

export function VideoPlayerCard(props: VideoPlayerCardProps) {
  const { uri, eyebrow, caption } = props;
  const [allowedUri, setAllowedUri] = useState<string>();
  // Creating a player starts buffering, even before the user presses Play.
  if (/^https?:\/\//i.test(uri) && allowedUri !== uri) {
    return <View style={styles.card}>
      <Text style={textStyles.eyebrow}>{eyebrow}</Text>
      {caption && <Text style={textStyles.meta}>{caption}</Text>}
      <Text style={textStyles.body}>Loading this video shares your IP address and request details with {new URL(uri).hostname}. You can skip it.</Text>
      <ActionButton label="Load video" onPress={() => setAllowedUri(uri)} />
    </View>;
  }
  return <Player key={uri} {...props} />;
}

function Player({ uri, eyebrow, videoName, caption }: VideoPlayerCardProps) {
  // No autoplay, the user starts it with the play button.
  // The player is released when this card unmounts, so nothing keeps playing in the background.
  const player = useVideoPlayer(uri);
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  // Android reports "idle" once a clip ends, so only block the button while it loads
  const canPlay = status !== "loading";

  // Our own button so playback doesn't depend on the native controls showing up
  const togglePlayback = () => {
    if (isPlaying) {
      player.pause();
      return;
    }
    // Start over once the clip has finished
    if (player.duration > 0 && player.currentTime >= player.duration - 0.1) player.replay();
    player.play();
  };

  if (status === "error") {
    return <UnavailableCard message={/^https?:/i.test(uri) ? "The video couldn't load. Check your connection and try again later." : "This video couldn't be played. The file may be unavailable or its format unsupported."} />;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <VideoView
        accessibilityLabel={videoName}
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
        nativeControls
        player={player}
        style={styles.video}
      />
      <ActionButton label={isPlaying ? "Pause video" : "Play video"} disabled={!canPlay} onPress={togglePlayback}
        accessibilityLabel={`${isPlaying ? "Pause" : "Play"} ${videoName}`} />
      {/* Slow or no internet leaves the player black, so say what's happening */}
      {status === "loading" && <Text accessibilityLiveRegion="polite" style={styles.caption}>Loading video…</Text>}
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

export function UnavailableCard({ message }: { message: string }) {
  return (
    <View accessibilityRole="text" style={styles.unavailable}>
      <Text style={styles.unavailableText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.button,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  eyebrow: textStyles.eyebrow,
  // Width follows the parent, height follows the 16:9 shape, so it fits any phone
  video: {
    aspectRatio: 16 / 9,
    backgroundColor: colors.text,
    borderRadius: radii.control,
    overflow: "hidden",
    width: "100%",
  },
  caption: textStyles.meta,
  unavailable: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.button,
    padding: spacing.md,
  },
  unavailableText: {
    color: colors.textMuted,
    fontSize: typography.body,
    fontStyle: "italic",
    lineHeight: typography.bodyLineHeight,
  },
});
