import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { BrandedPage } from "@/components/BrandedPage";
import { policyVersion } from "@/components/PolicyLink";
import { card } from "@/surfaces";
import { spacing, textStyles } from "@/theme";

const sections = [
  {
    title: "Privacy policy",
    paragraphs: [
      "Team 404 built this Keys2Fitness prototype for testing. Use sample information only. Anyone with access to this device can switch demo roles and see shared records.",
      "The demo opens without Firebase sign-in. This device or browser keeps the client profile, workout plans, assignments, recorded sets, history, read markers and shortcut choices so you can resume later. Switching roles or signing out does not clear them.",
      "Demo meals, check-ins, goals, coach profile edits, photos, messages and video reviews reset when the app reloads. Choosing a file gives the app access to it. The demo does not upload it. Your device may keep a cached copy. The original stays in your files.",
    ],
  },
  {
    title: "Account data",
    paragraphs: [
      "In account mode, Google Firebase Authentication processes your email and password to sign you in. Firestore stores your name, email, role, account creation time and the version of the terms you accept.",
      "When you save an account weight target or check-in, Firestore stores it under your account, including dates, weight and any measurements you enter. Choosing a different demo client does not change that account.",
      "You can edit or delete individual account check-ins in Progress. Clearing app or site data removes local records, including saved workouts, but does not delete your Firebase account or its records. Those remain until deleted. For account or data requests, see Contact below.",
    ],
  },
  {
    title: "Cookies and storage",
    paragraphs: [
      "The web preview uses browser storage for saved records and settings. Account mode can also store sign-in information. Blocking or clearing storage can interrupt sign-in or prevent changes from being saved.",
      "The app does not enable advertising cookies or analytics tracking. If you choose Load video for a sample clip, the video host receives your IP address and request details. You can skip the clip and keep using the app.",
    ],
  },
  {
    title: "Terms and conditions",
    paragraphs: [
      "Use the prototype only for authorized testing. Use files you own or have permission to share. Get permission from anyone shown. Do not enter private client information or use the demo to contact a real coach.",
      "Sample workouts, nutrition targets and feedback are examples. They do not provide medical advice or guarantee results. Ask a qualified professional about your needs before changing your exercise or diet.",
    ],
  },
  {
    title: "Payments and refunds",
    paragraphs: ["This prototype is free. It does not take payments, start subscriptions or charge for coaching. There are no in-app purchases to refund."],
  },
  {
    title: "Contact and accessibility",
    paragraphs: ["For help reading or using the app, or to request access, correction or deletion of account data, contact the person who provided your test build through your private invitation channel. Never send passwords, health records or private media in a public issue."],
  },
];

export default function Policies() {
  return <BrandedPage title="Privacy & terms" back={{
    label: "Back from privacy and terms",
    onPress: () => router.canGoBack() ? router.back() : router.replace("/auth/login"),
  }}>
    <Text style={textStyles.meta}>Keys2Fitness prototype · Updated {policyVersion}</Text>
    <View style={styles.document}>
      {sections.map(({ title, paragraphs }) => <View key={title} style={styles.section}>
        <Text accessibilityRole="header" style={textStyles.section}>{title}</Text>
        {paragraphs.map(paragraph => <Text key={paragraph} selectable style={textStyles.body}>{paragraph}</Text>)}
      </View>)}
    </View>
  </BrandedPage>;
}

const styles = StyleSheet.create({
  document: { ...card, gap: spacing.lg },
  section: { gap: spacing.sm },
});
