import { StyleSheet, Text, View, Image } from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors, layout } from "@/theme";

type ClientAvatarProps = {
  name: string;
  size?: number;
  clientId?: string;
};

export function ClientAvatar({
  name,
  size = layout.minTouchTarget,
  clientId,
}: ClientAvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase();

  // Load the saved photo for this specific client or coach.
  const [photo, setPhoto] = useState<{
    id: string;
    uri: string | null;
  } | null>(null);

  useFocusEffect(useCallback(() => {
    if (!clientId) return;

    let active = true;

    AsyncStorage.getItem(`k2f.dashboard.avatar.${clientId}`)
      .then((uri) => {
        if (active) setPhoto({ id: clientId, uri });
      })
      .catch(() => {
        if (active) setPhoto(null);
      });

    return () => {
      active = false;
    };
  }, [clientId]));

  // Prevent displaying another client's picture when switching users.
  const avatarUri = photo?.id === clientId ? photo?.uri : null;

  return (
    <View aria-hidden
      style={[
        styles.avatar,
        {
          height: size,
          width: size,
          borderRadius: size / 2,
        },
      ]}
    >
    {/* Show the saved photo or fall back to the initial */}
    {avatarUri ? (
      <Image
        source={{ uri: avatarUri }}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    ) : (
      <Text style={[styles.initial, { fontSize: size * 0.42 }]}>
        {initial}
      </Text>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: "hidden",
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    justifyContent: "center",
  },
  initial: {
    color: colors.primaryDeep,
    fontWeight: "700",
  },
});
