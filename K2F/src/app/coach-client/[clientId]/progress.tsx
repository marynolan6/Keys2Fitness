import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { getClientById } from "@/clients/mockClients";
import { BrandedPage } from "@/components/BrandedPage";
import { CoachClientCheckInSummary } from "@/components/CoachClientCheckInSummary";
import { builderStyles as styles } from "@/components/WorkoutBuilderControls";
import { BackButton } from "@/components/BackButton";

export default function ClientProgress() {
  const { clientId, from } = useLocalSearchParams<{ clientId: string; from?: string }>();
  const client = getClientById(clientId);
  return <BrandedPage coach title={client ? `Progress for ${client.name}` : "Client unavailable"}>
    <BackButton accessibilityLabel={from === "checkins" ? "Back to Check-ins" : client ? "Back to client profile" : "Back to client list"}
      onPress={() => router.dismissTo(from === "checkins" ? "/coach-checkins" : client ? {
        pathname: "/coach-client/[clientId]", params: { clientId },
      } : "/coach/client_list")} />
    {client ? <>
      <CoachClientCheckInSummary clientId={client.id} />
      <View style={styles.card}><Text accessibilityRole="header" style={styles.heading}>Fitness goal</Text>
        <Text style={styles.label}>{client.goal}</Text></View>
    </> : <Text style={styles.muted}>No client matches this link.</Text>}
  </BrandedPage>;
}
