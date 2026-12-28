import { useFocusEffect } from "expo-router";
import { useCallback, useState, useRef, useEffect } from "react";
import {
  Animated,
  AppState,
  Image,
  Platform,
  AccessibilityInfo,
  StyleSheet,
  Pressable,
  Text,
  View,
} from "react-native";

import { colors, spacing, textStyles } from "@/theme";
import { dashboardPeriod } from "@/utils/dashboardGreeting";
import { PageTitle } from "@/components/K2FBrand";

import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";

  export function DashboardGreeting({
    name,
    avatarUri,
    clientId,
    photoOnly = false,
  }: {
    name: string;
    avatarUri?: string | null;
    clientId?: string;
    photoOnly?: boolean;
  }) {
  const [clock, setClock] = useState({ greeting: "Welcome", date: "" });
  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      const { greeting, next } = dashboardPeriod(now);
      setClock({ greeting, date: now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) });
      timer = setTimeout(refresh, next.getTime() - now.getTime());
    }
    refresh();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") refresh(); });
    return () => { clearTimeout(timer); subscription.remove(); };
}, []));

const scale = useRef(new Animated.Value(1)).current;

useEffect(() => {
  let active = true;

  AccessibilityInfo.isReduceMotionEnabled()
    .then((reducedMotion) => {
      if (!active || reducedMotion) return;

      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.10,
          duration: 250,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 4,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]).start();
    })
    .catch(() => {});

  return () => {
    active = false;
    scale.stopAnimation();
  };
}, [scale]);

const initials = name
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((word) => word.charAt(0))
  .join("")
  .toUpperCase();

// Store a separate profile picture for each client.
const [savedAvatar, setSavedAvatar] = useState<string | null>(null);
const [photoReady, setPhotoReady] = useState(false);
const [photoError, setPhotoError] = useState("");

const photoKey = `k2f.dashboard.avatar.${clientId}`;

// Restore the client's previously selected picture.
useFocusEffect(useCallback(() => {
  if (!clientId) return;

  let active = true;
  setPhotoReady(false);

  AsyncStorage.getItem(photoKey)
    .then((photo) => {
      if (active) setSavedAvatar(photo);
    })
    .catch(() => {
      if (active) setPhotoError("Could not load photo.");
    })
    .finally(() => {
      if (active) setPhotoReady(true);
    });

  return () => {
    active = false;
  };
}, [clientId, photoKey]));

// Open the device's photo library.
async function changeProfilePicture() {
  if (!clientId) return;

  try {
    setPhotoError("");

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });

    if (result.canceled) return;

    const base64 = result.assets[0]?.base64;

    if (!base64 || base64.length > 1000000) {
      setPhotoError("Please select a smaller image.");
      return;
    }

    const picture = `data:image/jpeg;base64,${base64}`;

    await AsyncStorage.setItem(photoKey, picture);
    setSavedAvatar(picture);
  } catch {
    setPhotoError("Could not change profile picture.");
  }
}

const displayedAvatar = savedAvatar ?? avatarUri;

return (
  <View style={styles.group}>
    {/* Animated client profile picture */}
<Pressable
  onPress={changeProfilePicture}
  disabled={!clientId || !photoReady}
  accessibilityRole="button"
  accessibilityLabel="Change profile picture"
>
  <Animated.View
    style={[
      styles.avatarFrame,
      { transform: [{ scale }] },
    ]}
  >
    {displayedAvatar ? (
      <Image
        source={{ uri: displayedAvatar }}
        style={styles.avatar}
      />
    ) : (
      <View style={styles.initialsContainer}>
        <Text style={styles.initials}>{initials}</Text>
      </View>
    )}
  </Animated.View>

  {/* Only display the edit label on Profile pages */}
  {photoOnly && (
    <Text style={styles.changePhoto}>Edit photo</Text>
  )}
  {photoError ? (
    <Text style={styles.date}>{photoError}</Text>
  ) : null}
</Pressable>

    {/* Hide the greeting when displaying only the profile picture */}
    {!photoOnly && (
      <View style={styles.content}>
        <Text style={styles.greeting}>{clock.greeting},</Text>

        <PageTitle style={styles.name}>{name}</PageTitle>

        {clock.date ? (
          <Text style={styles.date}>{clock.date}</Text>
        ) : null}
      </View>
    )}
  </View>
);
}

const styles = StyleSheet.create({
  group: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },

  // Circular profile picture frame
  avatarFrame: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    borderColor: colors.primaryDark,
    padding: 3,
    backgroundColor: "#FFFFFF",
  },

  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 38,
  },

  // Fallback when no profile picture exists
  initialsContainer: {
    flex: 1,
    backgroundColor: "#DDEFF3",
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },

  initials: {
    color: colors.primaryDark,
    fontSize: 26,
    fontWeight: "700",
  },

  content: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },

  greeting: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: "600",
  },

  name: {
    ...textStyles.page,
    color: colors.text,
  },

  date: textStyles.meta,
  // Profile picture edit label
  changePhoto: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    marginTop: spacing.xs,
  },
});