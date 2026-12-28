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

import { card } from "@/surfaces";
import { colors, layout, pageContent, spacing, textStyles } from "@/theme";

import { ThemedBackground } from "@/components/ThemedBackground";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";

import { getClientById } from "@/clients/mockClients";
import { ClientAvatar } from "@/components/ClientAvatar";
import { BuilderButton } from "@/components/WorkoutBuilderControls";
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
        <SectionMasthead coach backLabel="Back from client profile" onBack={goBack} />

        {!client ? <View style={[styles.card, styles.profileCard]}>
          <PageTitle style={styles.sectionTitle}>Client not found</PageTitle>
          <Text style={styles.description}>No client matches ID {clientId ?? "(none)"}.</Text>
        </View> : <>
          <PageTitle>Client Profile</PageTitle>
          <View style={[styles.card, styles.profileCard]}>
          <ClientAvatar
            name={client.name}
            clientId={client.id}
            size={layout.minTouchTarget + spacing.md}
          />
            <Text style={styles.name}>{client.name}</Text>
            <Text style={styles.detail}>Client ID: {clientId}</Text>
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Current fitness plan</Text>
            <Text style={styles.description}>{client.plan}</Text>
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Goals and progress</Text>
            <Text style={styles.description}>{client.goal}</Text>
            <BuilderButton label="Nutrition overview" onPress={() => router.push({ pathname: "/coach-client/[clientId]/nutrition-overview", params: { clientId } })} />
            <BuilderButton label="Edit nutrition goals" secondary onPress={() => router.push({ pathname: "/coach-client/[clientId]/nutrition-goals", params: { clientId } })} />
            <BuilderButton label="Review progress" secondary onPress={() => router.push({ pathname: "/coach-client/[clientId]/progress", params: { clientId } })} />
          </View>
          <CoachClientCheckInSummary clientId={clientId} />
          {videos.length > 0 && <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Uploaded Form Checks</Text>
            {videos.map((video) => <View key={video.id} style={styles.videoRow}>
              <Text style={styles.description}>{video.title} · {video.status === "pending" ? "Awaiting review" : "Reviewed"} · {formatVideoDate(video.reviewedAt ?? video.submittedAt)}</Text>
              <BuilderButton label={video.status === "pending" ? "Review video" : "View feedback"} secondary
                accessibilityLabel={`${video.status === "pending" ? "Review" : "View feedback for"} ${video.title}`}
                onPress={() => router.push({ pathname: "/coach-videos/[videoId]", params: { videoId: video.id } })} />
            </View>)}
          </View>}
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Client details</Text>
            <BuilderButton label="Message client" accessibilityLabel={`Message ${client.name}`} secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/conversation", params: { clientId, from: "profile" },
            })} />
            <BuilderButton label="Diary and targets" accessibilityLabel="Nutrition diary and targets" secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/nutrition", params: { clientId },
            })} />
            <BuilderButton label="View Workouts →" secondary onPress={() => router.push({
              pathname: "/coach-client/[clientId]/workouts", params: { clientId },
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

  content: { ...pageContent, paddingBottom: spacing.xl },
  card: { ...card, gap: spacing.md },

  profileCard: {
    alignItems: "center",
  },

  name: textStyles.section,
  detail: textStyles.meta,
  sectionTitle: textStyles.section,
  description: { ...textStyles.body, color: colors.textMuted },

  videoRow: { gap: spacing.xs },
});
