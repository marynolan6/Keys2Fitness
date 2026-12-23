import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, I18nManager, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { coachCheckIns } from "@/checkins/coachCheckIns";
import { getClientById } from "@/clients/mockClients";
import { CoachCheckInDetails } from "@/components/CoachClientCheckInSummary";
import { PageTitle, SectionMasthead } from "@/components/K2FBrand";
import { PulsePressable } from "@/components/PulsePressable";
import { ThemedBackground } from "@/components/ThemedBackground";
import { colors, layout, radii, spacing, textStyles } from "@/theme";

export default function RecentCheckIns() {
  const insets = useSafeAreaInsets();
  const chevron = I18nManager.isRTL ? "chevron_left" : "chevron_right";
  return <ThemedBackground>
    <FlatList data={coachCheckIns} keyExtractor={item => item.id}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}
      ListHeaderComponent={<View style={styles.header}>
        <SectionMasthead coach backLabel="Back to coach home" onBack={() => router.dismissTo("/coach")} />
        <PageTitle>Recent Check-ins</PageTitle>
        <Text style={textStyles.meta}>Sample check-ins, newest first. Select a client to review progress.</Text>
      </View>}
      ListEmptyComponent={<Text style={textStyles.body}>No recent client check-ins.</Text>}
      renderItem={({ item }) => {
        const name = getClientById(item.clientId)?.name ?? item.clientName;
        return <PulsePressable style={styles.card} accessibilityHint="Opens this client's progress"
          onPress={() => router.push({ pathname: "/coach-client/[clientId]/progress", params: { clientId: item.clientId, from: "checkins" } })}>
          <View style={styles.row}>
            <View style={styles.identity}>
              <Text style={textStyles.section}>{name}</Text>
              <Text style={styles.date}>{item.date}</Text>
            </View>
            <SymbolView name={{ ios: "chevron.forward", android: chevron, web: chevron }} size={spacing.lg}
              tintColor={colors.primaryDeep} accessible={false} aria-hidden />
          </View>
          <CoachCheckInDetails entry={item} />
        </PulsePressable>;
      }} />
  </ThemedBackground>;
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center", paddingHorizontal: spacing.lg, gap: spacing.md },
  header: { gap: spacing.sm },
  card: { backgroundColor: colors.surface, minHeight: layout.minTouchTarget, borderRadius: radii.card, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  identity: { flex: 1, gap: spacing.xs },
  date: { ...textStyles.label, color: colors.primaryDeep },
});
