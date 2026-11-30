import { useLocalSearchParams, router } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVideoDate } from "@/videoReviews/videoReview";
import { useVideoReviewQueue } from "@/videoReviews/videoReviewStore";

import { colors, radii, spacing, typography, layout } from "@/theme";

import { ThemedBackground } from "@/components/ThemedBackground";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";

import { getClientById } from "@/clients/mockClients";
import { ClientAvatar } from "@/components/ClientAvatar";
import { BuilderButton } from "@/components/WorkoutBuilderControls";
import { BackButton } from "@/components/BackButton";
import { CoachClientCheckInSummary } from "@/components/CoachClientCheckInSummary";

export default function ClientProfile() {
  const insets = useSafeAreaInsets();
  const { clientId } = useLocalSearchParams<{ clientId: string }>();
  const client = getClientById(clientId);

  const { pending, reviewed } = useVideoReviewQueue();
  const videos = [...pending, ...reviewed].filter((video) => video.clientId === clientId);
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/coach/client_list");
    }
  };

  return (
    <ThemedBackground>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      >
        <K2FBrand coach />
        <BackButton accessibilityLabel="Back from client profile" onPress={goBack} />

        {!client ? <View style={[styles.card, styles.profileCard]}>
          <PageTitle style={styles.sectionTitle}>Client not found</PageTitle>
          <Text style={styles.description}>No client matches ID {clientId ?? "(none)"}.</Text>
        </View> : <>
          <PageTitle>Client Profile</PageTitle>
          <View style={[styles.card, styles.profileCard]}>
            <ClientAvatar name={client.name} size={64} />
            <Text style={styles.name}>{client.name}</Text>
            <Text style={styles.detail}>Client ID: {clientId}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Current Fitness Plan</Text>
            <Text style={styles.description}>{client.plan}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Fitness Goals</Text>
            <Text style={styles.description}>{client.goal}</Text>
          </View>
          <CoachClientCheckInSummary clientId={clientId} />
          {videos.length > 0 && <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Uploaded Form Checks</Text>
            {videos.map((video) => <View key={video.id} style={styles.videoRow}>
              <Text style={styles.description}>{video.status === "pending" ? "Awaiting review" : "Reviewed"} · {formatVideoDate(video.reviewedAt ?? video.submittedAt)}</Text>
              <BuilderButton label={`${video.status === "pending" ? "Review" : "View feedback for"} ${video.exerciseName}`} secondary
                onPress={() => router.push({ pathname: "/coach-videos/[videoId]", params: { videoId: video.id } })} />
            </View>)}
          </View>}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Client Details</Text>
            <BuilderButton label={`Message ${client.name}`} secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/conversation", params: { clientId, from: "profile" },
            })} />
            <BuilderButton label="Nutrition targets and tips" secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/nutrition", params: { clientId },
            })} />
            <BuilderButton label="View Workouts →" secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/workouts", params: { clientId },
            })} />
            <BuilderButton label="View Progress →" secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/progress", params: { clientId },
            })} />
          </View>
        </>}
      </ScrollView>
    </ThemedBackground>
  );
}
const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  content: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },


  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },

  profileCard: {
    alignItems: "center",
  },

  name: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "700",
  },

  detail: {
    color: colors.textMuted,
    fontSize: typography.body,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: "700",
  },

  description: {
    color: colors.textMuted,
    fontSize: typography.body,
    lineHeight: 24,
  },

  videoRow: { gap: spacing.xs },
});
