import type { ReactNode } from "react";
import { Text } from "react-native";
import { VideoPlayerCard } from "@/components/VideoPlayerCard";
import { MediaSheet } from "@/components/MediaSheet";
import { textStyles } from "@/theme";

export function ChatVideoSheet({ title, name, uri, backLabel, onClose, children }: {
  title: string; name: string; uri: string; backLabel: string; onClose: () => void; children: ReactNode;
}) {
  return <MediaSheet title={title} onClose={onClose} backLabel={backLabel}>
    <Text style={textStyles.label}>{name}</Text>
    <VideoPlayerCard key={uri} uri={uri} eyebrow="Workout video" videoName={name} />
    {children}
  </MediaSheet>;
}
