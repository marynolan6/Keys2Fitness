import type { ReactNode } from "react";
import { Text } from "react-native";
import { BackButton } from "@/components/BackButton";
import { VideoPlayerCard } from "@/components/VideoPlayerCard";
import { MediaSheet } from "@/components/MediaSheet";
import { textStyles } from "@/theme";

export function ChatVideoSheet({ title, name, uri, backLabel, onClose, children }: {
  title: string; name: string; uri: string; backLabel: string; onClose: () => void; children: ReactNode;
}) {
  return <MediaSheet title={title} onClose={onClose} footer={<BackButton accessibilityLabel={backLabel} onPress={onClose} />}>
    <Text style={textStyles.label}>{name}</Text>
    <VideoPlayerCard key={uri} uri={uri} eyebrow="Workout video" videoName={name} />
    {children}
  </MediaSheet>;
}
