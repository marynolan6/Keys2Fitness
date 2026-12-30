import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { getClientById } from "@/clients/mockClients";
import { getCoachClientCheckIns } from "@/checkins/coachCheckIns";
import { useCheckIns } from "@/checkins/checkInStore";
import { sampleCheckInAsOf } from "@/checkins/mockCheckIns";
import { BrandedPage } from "@/components/BrandedPage";
import { GoalRingsOverview } from "@/components/GoalRingsOverview";
import { PopCard } from "@/components/Motion";
import { WeightProgressChart } from "@/components/WeightProgressChart";
import { activeWeightGoal } from "@/goals/goalProgress";
import { useGoals } from "@/goals/goalStore";
import { localDateString } from "@/utils/calendarDate";
import { CoachCheckInDetails } from "@/components/CoachClientCheckInSummary";
import { BuilderButton, builderStyles as styles } from "@/components/WorkoutBuilderControls";

export default function ClientProgress() {
  const { clientId, from, date } = useLocalSearchParams<{ clientId: string; from?: string; date?: string }>();
  const client = getClientById(clientId);
  const entries = getCoachClientCheckIns(clientId);
  // Demo measurements and goals are scoped to the client in this route,
  // rather than to the signed-in account or the client's Home preview.
  const goals = useGoals(client?.id ?? null);
  const checkIns = useCheckIns(client?.id ?? null);
  const chartThrough = checkIns.reduce((latest, { date }) => date > latest ? date : latest, sampleCheckInAsOf);
  const params = { clientId, ...(date && { date }) };
  const overview = { pathname: "/coach-client/[clientId]/nutrition-overview", params } as const;
  const back = () => {
    if (from === "checkins") router.dismissTo("/coach-checkins");
    else if (!client) router.dismissTo("/coach/client_list");
    else if (from === "overview" && router.canGoBack()) router.back();
    else if (from === "overview") router.replace(overview);
    else router.dismissTo({ pathname: "/coach-client/[clientId]", params: { clientId } });
  };
  return <BrandedPage coach title={client ? `Progress for ${client.name}` : "Client unavailable"} back={{
    label: from === "checkins" ? "Back to Check-ins" : !client ? "Back to client list" : from === "overview" ? "Back to nutrition overview" : "Back to client profile", onPress: back }}>
    {client ? <>
      <PopCard key={`goals-${client.id}`} style={styles.card}>{() => <>
        <Text accessibilityRole="header" style={styles.heading}>Fitness goal</Text>
        <Text style={styles.label}>{client.goal}</Text>
        <Text style={styles.muted}>{goals.length} {goals.length === 1 ? "goal" : "goals"} · Demo: {client.name}</Text>
        <GoalRingsOverview goals={goals} checkIns={checkIns} />
      </>}</PopCard>
      <WeightProgressChart key={`weight-${client.id}`} checkIns={checkIns} through={chartThrough} goal={activeWeightGoal(goals, localDateString())} />
      <Text accessibilityRole="header" style={styles.heading}>Recent check-ins</Text>
      {entries.length ? entries.map((entry, index) => <View key={entry.id} style={styles.card}>
        <Text style={styles.label}>{index === 0 ? "Latest check-in" : "Previous check-in"} · {entry.date}</Text>
        <CoachCheckInDetails entry={entry} />
      </View>) : <Text style={styles.muted}>No check-ins yet for this client.</Text>}
      <BuilderButton label="Nutrition overview" secondary onPress={() => from === "overview" ? back() : router.push({ ...overview, params: { ...params, from: "progress" } })} />
      <BuilderButton label="Edit nutrition goals" secondary onPress={() => router.push({ pathname: "/coach-client/[clientId]/nutrition-goals", params: { ...params, from: "progress" } })} />
    </> : <Text style={styles.muted}>No client matches this link.</Text>}
  </BrandedPage>;
}
