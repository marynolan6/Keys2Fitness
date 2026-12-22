import { useNavigation, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";


import { signOut } from "firebase/auth";
import { accounts } from "@/lib/firebase";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { PulsePressable } from "@/components/PulsePressable";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";

import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

export default function CoachProfile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);

  const navigation = useNavigation();
  const [profile, setProfile] = useState({
    displayName: "First Last", email: "coach@example.com", specialty: "Strength and conditioning",
    bio: "Helping clients build sustainable habits and confidence.", profileVisible: true, clientNotifications: true,
  });
  const [draft, setDraft] = useState<typeof profile | null>(null);
  const cancelEditing = () => setDraft(null);
  useEffect(() => navigation.addListener("blur", cancelEditing), [navigation]);
  const { saved, confirmSave } = useSaveConfirmation(cancelEditing);
  const { displayName, email, specialty, bio, profileVisible, clientNotifications } = draft ?? profile;

  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    if (!accounts) { router.replace("/auth/login"); return; }
    const { auth } = accounts;
    Alert.alert(
      "Log out",
      "Are you sure you want to log out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log out",
          style: "destructive",
          onPress: async () => {
            try {
              setLoggingOut(true);
              await signOut(auth);
              router.replace("/auth/login");
            } catch (error) {
              console.error("Logout failed:", error);
              setLoggingOut(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <ThemedBackground>
      <TabScrollView style={styles.screen} contentContainerStyle={[styles.screenContent, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.content}>
          <K2FBrand coach />

          <View style={styles.titleRow}>
            <View accessibilityLabel="Coach profile photo placeholder" style={styles.avatar}>
              <Text style={styles.avatarText}>C</Text>
            </View>
            <PageTitle style={styles.title}>Coach profile</PageTitle>
          </View>
          <Text style={styles.subtitle}>Manage how your profile appears to clients</Text>

          <View style={styles.profileCard}>
            <View style={[styles.cardHeader, compact && styles.compactColumn]}>
              <View style={styles.headerCopy}>
                <Text style={styles.cardTitle}>Profile information</Text>
                <Text style={styles.cardSummary}>Keep your coaching details current and personal.</Text>
              </View>
              {!draft && (
                <ActionButton inline={!compact} label="Edit" disabled={saved} onPress={() => setDraft(profile)} />
              )}
            </View>

            {draft ? (
              <>
                <Field label="Display name" value={displayName} disabled={saved} onChangeText={displayName => setDraft({ ...draft, displayName })} />
                <Field label="Email address" value={email} disabled={saved} keyboardType="email-address" onChangeText={email => setDraft({ ...draft, email })} />
                <Field label="Coaching specialty" value={specialty} disabled={saved} onChangeText={specialty => setDraft({ ...draft, specialty })} />
                <Field label="Bio" value={bio} disabled={saved} multiline onChangeText={bio => setDraft({ ...draft, bio })} />

                <Text style={styles.preferenceHeading}>Profile customization</Text>
                <PreferenceRow
                  label="Visible to clients"
                  description="Allow assigned clients to view your coach profile."
                  value={profileVisible}
                  disabled={saved} onValueChange={profileVisible => setDraft({ ...draft, profileVisible })}
                />
                <PreferenceRow
                  label="Client notifications"
                  description="Receive notifications about client activity and messages."
                  value={clientNotifications}
                  disabled={saved} onValueChange={clientNotifications => setDraft({ ...draft, clientNotifications })}
                />

                <ActionRow style={styles.actionRow}>
                  <ActionButton label="Cancel" secondary disabled={saved} onPress={cancelEditing} />
                  <ActionButton label="Save changes" success={saved} onPress={() => { setProfile(draft); confirmSave(); }} />
                </ActionRow>
              </>
            ) : (
              <>
                <ProfileValue label="Display name" value={displayName} />
                <ProfileValue label="Email" value={email} />
                <ProfileValue label="Specialty" value={specialty} />
                <ProfileValue label="Bio" value={bio} />
                <Text style={styles.preferenceHeading}>Profile customization</Text>
                <ProfileValue label="Client visibility" value={profileVisible ? "Visible" : "Hidden"} />
                <ProfileValue label="Client notifications" value={clientNotifications ? "On" : "Off"} />
              </>
            )}
          </View>

          <View style={styles.linksCard}>
            <Text style={styles.cardTitle}>Account</Text>
            <Text style={styles.cardSummary}>Update app preferences and account details.</Text>
            { /* change later to pop up screen with preferences/settings*/ }
            <ProfileLink label="Preferences" description="Notifications, appearance, and app behavior" onPress={() => router.push("/coach/subscreens/preferences")} />
            <ProfileLink label="Account settings" description="Password, email, and account security" onPress={() => router.push("/coach/subscreens/settings")} />
          </View>

          <ActionButton label={!accounts ? "Switch demo role" : loggingOut ? "Logging out..." : "Log out"} style={styles.logoutButton}
            accessibilityLabel={accounts ? "Log out" : "Switch demo role"} secondary disabled={loggingOut} onPress={handleLogout} />
        </View>
      </TabScrollView>
    </ThemedBackground>
  );
}

function Field({ label, value, disabled, multiline = false, keyboardType = "default", onChangeText }: { label: string; value: string; disabled: boolean; multiline?: boolean; keyboardType?: "default" | "email-address"; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        editable={!disabled}
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
      />
    </View>
  );
}

function PreferenceRow({ label, description, value, disabled, onValueChange }: { label: string; description: string; value: boolean; disabled: boolean; onValueChange: (value: boolean) => void }) {
  return (
    <View style={styles.preferenceRow}>
      <View style={styles.preferenceCopy}>
        <Text style={styles.preferenceLabel}>{label}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
      <Switch accessibilityLabel={label} disabled={disabled} value={value} onValueChange={onValueChange} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} />
    </View>
  );
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return <View style={styles.value}><Text style={styles.valueLabel}>{label}</Text><Text style={styles.valueText}>{value}</Text></View>;
}

function ProfileLink({ label, description, onPress }: { label: string; description: string; onPress: () => void }) {
  return (
    <PulsePressable onPress={onPress} style={styles.profileLink}>
      <View style={styles.preferenceCopy}><Text style={styles.preferenceLabel}>{label}</Text><Text style={styles.preferenceDescription}>{description}</Text></View>
      <Text style={styles.chevron}>›</Text>
    </PulsePressable>
  );
}

const avatarSize = layout.minTouchTarget + spacing.md;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: { padding: spacing.lg },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  title: { flex: 1, ...textStyles.page },
  avatar: { alignItems: "center", backgroundColor: colors.primaryDark, borderRadius: avatarSize / 2, height: avatarSize, justifyContent: "center", width: avatarSize },
  avatarText: { color: colors.surface, fontSize: typography.body, fontWeight: "700" },
  subtitle: { color: colors.textMuted, fontSize: typography.body, fontWeight: "700", marginBottom: spacing.lg, marginTop: spacing.xs },
  profileCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.card, borderWidth: 1, padding: spacing.lg },
  linksCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.card, borderWidth: 1, marginTop: spacing.md, padding: spacing.lg },
  cardHeader: { alignItems: "center", flexDirection: "row", gap: spacing.md, justifyContent: "space-between" },
  compactColumn: { alignItems: "stretch", flexDirection: "column" },
  headerCopy: { flex: 1 },
  cardTitle: textStyles.section,
  cardSummary: { color: colors.textMuted, fontSize: typography.label, marginTop: spacing.xs },
  field: { marginTop: spacing.md },
  fieldLabel: { color: colors.text, fontSize: typography.label, fontWeight: "700", marginBottom: spacing.xs },
  input: { borderColor: colors.border, borderRadius: radii.control, borderWidth: 1, color: colors.text, fontSize: typography.body, minHeight: layout.minTouchTarget, paddingHorizontal: spacing.md },
  multilineInput: { minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" },
  preferenceHeading: { color: colors.text, fontSize: typography.body, fontWeight: "700", marginTop: spacing.lg },
  preferenceRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: spacing.md, justifyContent: "space-between", marginTop: spacing.md, paddingTop: spacing.md },
  preferenceCopy: { flex: 1 },
  preferenceLabel: { color: colors.text, fontSize: typography.body, fontWeight: "700" },
  preferenceDescription: { color: colors.textMuted, fontSize: typography.label, marginTop: spacing.xs },
  actionRow: { marginTop: spacing.lg },
  value: { marginTop: spacing.md },
  valueLabel: { color: colors.textMuted, fontSize: typography.label },
  valueText: { color: colors.text, fontSize: typography.body, fontWeight: "700", marginTop: spacing.xs },
  profileLink: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: spacing.md, marginTop: spacing.md, paddingTop: spacing.md },
  chevron: { color: colors.primaryDark, fontSize: 30, lineHeight: 30 },
  logoutButton: { marginTop: spacing.md },
});
