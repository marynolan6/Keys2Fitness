import { useNavigation, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  Image,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { signOut } from "firebase/auth";
import { accounts } from "@/lib/firebase";
import { ActionButton, ActionRow } from "@/components/ActionButton";
import { useSaveConfirmation } from "@/hooks/useSaveConfirmation";

import { QuickActionPreferences } from "@/profile/QuickActionPreferences";
import { ProgressEmptyState } from "@/components/ProgressEmptyState";
import { ProgressStatsSection } from "@/components/ProgressStatsSection";
import { ThemedBackground } from "@/components/ThemedBackground";
import { TabScrollView } from "@/components/TabScrollView";
import { K2FBrand, PageTitle } from "@/components/K2FBrand";
import { useCheckIns } from "@/checkins/checkInStore";
import { useAccountWeights } from "@/checkins/useAccountWeights";
import { useAccountId } from "@/hooks/useAccountId";
import { useWorkoutLibraryState } from "@/workouts/workoutLibraryStore";
import { sortCheckInsNewestFirst } from "@/checkins/checkIn";
import { mockClientStats } from "@/profile/mockStats";
import { ClientStats, hasRecordedProgress } from "@/profile/stats";
import { centimetersToInches, defaultProfile, EditableProfile, formatHeightImperial, normalizeProfile, validateProfile } from "@/profile/profile";
import { loadProfile, saveProfile } from "@/profile/profileStorage";
import { colors, isCompactLayout, layout, radii, spacing, textStyles, typography } from "@/theme";

function describeProfileDetails(stats: ClientStats): string | undefined {
  const parts = [
    stats.heightCm !== null ? formatHeightImperial(centimetersToInches(stats.heightCm)) : null,
    stats.age !== null ? `${stats.age} years old` : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export default function Profile() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const compact = isCompactLayout(width, fontScale);
  const [profile, setProfile] = useState<EditableProfile>(defaultProfile);
  const [draft, setDraft] = useState<EditableProfile | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string>();
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [writing, setWriting] = useState(false);
  const { saved, confirmSave } = useSaveConfirmation(() => setDraft(null));
  const busy = writing || saved;

  useEffect(() => {
    loadProfile()
      .then(setProfile)
      .catch(() => {
        setFeedback("We could not load your saved profile. Showing the default information.");
        setFeedbackIsError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const updateDraft = <K extends keyof EditableProfile>(field: K, value: EditableProfile[K]) => {
    setDraft(current => current && { ...current, [field]: value });
    setErrors((current) => ({ ...current, [field]: "" }));
    setFeedback(undefined);
  };

  const updatePreference = (field: keyof EditableProfile["preferences"], value: boolean) => {
    setDraft(current => current && ({
      ...current,
      preferences: { ...current.preferences, [field]: value },
    }));
    setFeedback(undefined);
  };

  const beginEditing = () => {
    setDraft(profile);
    setErrors({});
    setFeedback(undefined);
  };

  const cancelEditing = useCallback(() => {
    setDraft(null);
    setErrors({});
    setFeedback(undefined);
  }, []);
  useEffect(() => navigation.addListener("blur", cancelEditing), [navigation, cancelEditing]);

  const handleSave = async () => {
    if (busy || !draft) return;

    const updated = normalizeProfile(draft);
    const validationErrors = validateProfile(updated);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback("Please fix the highlighted fields before saving.");
      setFeedbackIsError(true);
      return;
    }

    try {
      setWriting(true);
      await saveProfile(updated);
      setProfile(updated);
      if (navigation.isFocused()) confirmSave();
      setErrors({});
      setFeedback("Profile and preferences saved.");
      setFeedbackIsError(false);
    } catch {
      setFeedback("Your changes could not be saved. Your existing information is unchanged.");
      setFeedbackIsError(true);
    } finally {
      setWriting(false);
    }
  };

  const library = useWorkoutLibraryState();
  const checkIns = useCheckIns(!accounts && library.status === "ready" ? library.data.previewClientId : null);
  const [latest] = sortCheckInsNewestFirst(checkIns);
  const { entries, error: weightError } = useAccountWeights(useAccountId());
  const weight = entries?.[0];
  const stats: ClientStats = {
    ...mockClientStats,
    latestWeight: weight ? { date: weight.date, value: weight.weightLb, unit: "lb" }
      : latest ? { date: latest.date, value: latest.weightKg, unit: "kg" } : null,
    heightCm: mockClientStats.heightCm === null ? null : Number(profile.heightInches) * 2.54,
    age: mockClientStats.age === null ? null : Number(profile.age),
  };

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
      <TabScrollView style={styles.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.screenContent, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.content}>
          <K2FBrand />
          <View style={styles.titleRow}>
            <View accessible accessibilityLabel="Profile photo placeholder" style={styles.avatar}>
              <Image accessibilityLabel="Piplup profile photo" source={require("../../../assets/images/piplup-profile.jpg")} style={styles.avatarImage} />
            </View>
            <PageTitle style={styles.title}>{profile.fullName}</PageTitle>
          </View>
          <Text style={styles.subtitle}>View your information here</Text>

          <View style={styles.profileCard}>
            <View style={[styles.cardHeader, compact && styles.compactColumn]}>
              <View style={styles.headerCopy}>
                <Text style={styles.cardTitle}>Profile information</Text>
                <Text style={styles.cardSummary}>Keep your account details accurate and personal.</Text>
              </View>
              {!draft && !loading && (
                <ActionButton inline={!compact} label="Edit" secondary disabled={busy} accessibilityLabel="Edit profile and preferences" onPress={beginEditing} />
              )}
            </View>

            {loading ? (
              <Text style={styles.cardSummary}>Loading saved profile...</Text>
            ) : draft ? (
              <>
                <Field label="Full name" value={draft.fullName} error={errors.fullName} disabled={busy} onChangeText={(value) => updateDraft("fullName", value)} />
                <Field label="Email address" value={draft.email} error={errors.email} disabled={busy} keyboardType="email-address" onChangeText={(value) => updateDraft("email", value)} />
                <View style={[styles.fieldRow, compact && styles.compactColumn]}>
                  <View style={styles.fieldColumn}>
                    <Field label="Height (inches)" value={draft.heightInches} error={errors.heightInches} disabled={busy} keyboardType="numeric" onChangeText={(value) => updateDraft("heightInches", value)} />
                  </View>
                  <View style={styles.fieldColumn}>
                    <Field label="Age" value={draft.age} error={errors.age} disabled={busy} keyboardType="numeric" onChangeText={(value) => updateDraft("age", value)} />
                  </View>
                </View>

                <Text style={styles.preferenceHeading}>Account preferences</Text>
                <PreferenceRow label="Coach updates" description="Receive important messages from your coach." value={draft.preferences.coachUpdates} disabled={busy} onValueChange={(value) => updatePreference("coachUpdates", value)} />
                <PreferenceRow label="Weekly progress summary" description="Get a weekly reminder of your progress." value={draft.preferences.weeklySummary} disabled={busy} onValueChange={(value) => updatePreference("weeklySummary", value)} />

                {!saved && feedback && <Feedback message={feedback} isError={feedbackIsError} />}
                <ActionRow style={styles.actionRow}>
                  <ActionButton label="Cancel" secondary disabled={busy} onPress={cancelEditing} />
                  <ActionButton label="Save changes" saving={writing} success={saved} onPress={handleSave} />
                </ActionRow>
              </>
            ) : (
              <>
                <ProfileValue label="Name" value={profile.fullName} />
                <ProfileValue label="Email" value={profile.email} />
                <View style={[styles.valueRow, compact && styles.compactColumn]}>
                  <View style={styles.valueColumn}><ProfileValue label="Height" value={formatHeightImperial(Number(profile.heightInches))} /></View>
                  <View style={styles.valueColumn}><ProfileValue label="Age" value={`${profile.age} years`} /></View>
                </View>
                <Text style={styles.preferenceHeading}>Preferences</Text>
                <ProfileValue label="Coach updates" value={profile.preferences.coachUpdates ? "On" : "Off"} />
                <ProfileValue label="Weekly progress summary" value={profile.preferences.weeklySummary ? "On" : "Off"} />
                {feedback && <Feedback message={feedback} isError={feedbackIsError} />}
              </>
            )}
          </View>

          {!!weightError && <Text accessibilityRole="alert" style={styles.errorText}>{weightError}</Text>}
          {hasRecordedProgress(stats) ? (
            <View style={styles.section}><ProgressStatsSection stats={stats} /></View>
          ) : (
            <View style={styles.section}>
              <ProgressEmptyState profileDetails={describeProfileDetails(stats)} onMessageCoach={() => router.push("/client/messages")} />
            </View>
          )}
          <ActionButton label="View Progress" style={styles.section} secondary onPress={() => router.push("/client/progress")} />
          <View style={styles.section}><QuickActionPreferences /></View>
          <ActionButton label={!accounts ? "Switch demo role" : loggingOut ? "Logging out..." : "Log out"} style={styles.section}
            accessibilityLabel={accounts ? "Log out" : "Switch demo role"} secondary disabled={loggingOut} onPress={handleLogout} />
        </View>
      </TabScrollView>
    </ThemedBackground>
  );
}

function Field({ label, value, error, disabled = false, keyboardType = "default", onChangeText }: { label: string; value: string; error?: string; disabled?: boolean; keyboardType?: "default" | "email-address" | "numeric"; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={keyboardType === "email-address" ? "none" : "words"}
        editable={!disabled}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        style={[styles.input, error && styles.inputError]}
        value={value}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function PreferenceRow({ label, description, value, disabled = false, onValueChange }: { label: string; description: string; value: boolean; disabled?: boolean; onValueChange: (value: boolean) => void }) {
  return (
    <View style={styles.preferenceRow}>
      <View style={styles.preferenceCopy}><Text style={styles.preferenceLabel}>{label}</Text><Text style={styles.preferenceDescription}>{description}</Text></View>
      <Switch accessibilityLabel={label} disabled={disabled} value={value} onValueChange={onValueChange} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} />
    </View>
  );
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return <View style={styles.value}><Text style={styles.valueLabel}>{label}</Text><Text style={styles.valueText}>{value}</Text></View>;
}

function Feedback({ message, isError }: { message: string; isError: boolean }) {
  return <View style={[styles.feedback, isError ? styles.feedbackError : styles.feedbackSuccess]}><Text style={styles.feedbackText}>{message}</Text></View>;
}

const avatarSize = layout.minTouchTarget + spacing.md;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: { padding: spacing.lg },
  content: { width: "100%", maxWidth: layout.maxContentWidth, alignSelf: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  title: { flex: 1, ...textStyles.page },
  avatar: { alignItems: "center", backgroundColor: colors.surfaceMuted, borderColor: colors.border, borderRadius: avatarSize / 2, borderWidth: 1, height: avatarSize, justifyContent: "center", width: avatarSize },
  avatarImage: { borderRadius: avatarSize / 2, height: "100%", width: "100%" },
  subtitle: { color: colors.textMuted, fontSize: typography.body, fontWeight: "700", marginBottom: spacing.lg, marginTop: spacing.xs },
  profileCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.card, borderWidth: 1, padding: spacing.lg },
  cardHeader: { alignItems: "center", flexDirection: "row", gap: spacing.md, justifyContent: "space-between" },
  compactColumn: { alignItems: "stretch", flexDirection: "column" },
  headerCopy: { flex: 1 },
  cardTitle: textStyles.section,
  cardSummary: { color: colors.textMuted, fontSize: typography.label, marginTop: spacing.xs },
  field: { marginTop: spacing.md },
  fieldLabel: { color: colors.text, fontSize: typography.label, fontWeight: "700", marginBottom: spacing.xs },
  input: { borderColor: colors.border, borderRadius: radii.control, borderWidth: 1, color: colors.text, fontSize: typography.body, minHeight: layout.minTouchTarget, paddingHorizontal: spacing.md },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: typography.label, marginTop: spacing.xs },
  fieldRow: { flexDirection: "row", gap: spacing.md },
  fieldColumn: { flex: 1 },
  preferenceHeading: { color: colors.text, fontSize: typography.body, fontWeight: "700", marginTop: spacing.lg },
  preferenceRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: spacing.md, justifyContent: "space-between", marginTop: spacing.md, paddingTop: spacing.md },
  preferenceCopy: { flex: 1 },
  preferenceLabel: { color: colors.text, fontSize: typography.body, fontWeight: "700" },
  preferenceDescription: { color: colors.textMuted, fontSize: typography.label, marginTop: spacing.xs },
  actionRow: { marginTop: spacing.lg },
  feedback: { borderRadius: radii.control, marginTop: spacing.md, padding: spacing.md },
  feedbackError: { backgroundColor: colors.dangerMuted, borderColor: colors.danger, borderWidth: 1 },
  feedbackSuccess: { backgroundColor: colors.achievedMuted, borderColor: colors.achieved, borderWidth: 1 },
  feedbackText: { color: colors.text, fontSize: typography.label, fontWeight: "700" },
  value: { marginTop: spacing.md },
  valueRow: { flexDirection: "row", gap: spacing.md },
  valueColumn: { flex: 1 },
  valueLabel: { color: colors.textMuted, fontSize: typography.label },
  valueText: { color: colors.text, fontSize: typography.body, fontWeight: "700", marginTop: spacing.xs },
  section: { marginTop: spacing.md },
});
