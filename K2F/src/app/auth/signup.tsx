import { router } from "expo-router";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useState } from "react";
import { Platform, Text, TextInput } from "react-native";
import { AuthFormScreen, authFormStyles as styles } from "@/components/AuthFormScreen";
import { ActionButton } from "@/components/ActionButton";
import { PulsePressable } from "@/components/PulsePressable";
import { PageTitle } from "@/components/K2FBrand";
import { PolicyLink, policyVersion } from "@/components/PolicyLink";
import { colors, textStyles } from "@/theme";
import { validateEmail, validatePassword } from "@/validation/login";

import { DemoLogin } from "@/components/DemoLogin";
import { accounts, type AccountServices } from "@/lib/firebase";

export default function SignupScreen() {
  return accounts ? <AccountSignup {...accounts} /> : <DemoLogin />;
}

function AccountSignup({ auth, db }: AccountServices) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toggleTerms = () => setAccepted(value => !value);

  const handleSubmit = async () => {
    if (isSubmitting || !accepted) return;
    if (!firstName.trim() || !lastName.trim()) return setError("Enter your first and last name.");
    const invalid = validateEmail(email) ?? validatePassword(password);
    if (invalid) return setError(invalid);
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setError("");

    setIsSubmitting(true);
    let createdUid: string | undefined;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      createdUid = user.uid;
      try {
        await setDoc(doc(db, "users", user.uid), {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role: "client",
          acceptedTermsVersion: policyVersion,
          createdAt: serverTimestamp(),
        });
      } finally {
        // Firebase signs the new user in before the profile write can fail.
        if (auth.currentUser?.uid === user.uid) await signOut(auth);
      }
      router.dismissTo("/auth/login");
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
      if (createdUid) {
        setError(auth.currentUser?.uid === createdUid
          ? "Your login was created, but sign-out failed. Contact the person who invited you."
          : "Your login was created, but we couldn't save your profile and terms. Contact the person who invited you.");
      } else if (code === "auth/email-already-in-use") {
        setError("An account already exists with this email.");
      } else if (code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (code === "auth/weak-password") {
        setError("Please choose a stronger password.");
      } else {
        setError("Unable to create the account. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormScreen>
      <PageTitle style={styles.title}>Create account</PageTitle>
      <Text style={styles.subtitle}>Use test details. Firebase stores your name, email and acceptance of these terms for your account.</Text>

      <Text style={styles.label}>First name</Text>
      <TextInput accessibilityLabel="First name" autoComplete="given-name" style={styles.input} placeholder="Enter your first name"
        placeholderTextColor={colors.textMuted} value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
      <Text style={styles.label}>Last name</Text>
      <TextInput accessibilityLabel="Last name" autoComplete="family-name" style={styles.input} placeholder="Enter your last name"
        placeholderTextColor={colors.textMuted} value={lastName} onChangeText={setLastName} autoCapitalize="words" />
      <Text style={styles.label}>Email</Text>
      <TextInput accessibilityLabel="Email" autoComplete="email" style={styles.input} placeholder="Enter your email" placeholderTextColor={colors.textMuted}
        value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Text style={styles.label}>Password</Text>
      <TextInput accessibilityLabel="Password" autoComplete="new-password" style={styles.input} placeholder="Enter your password"
        placeholderTextColor={colors.textMuted} value={password} onChangeText={setPassword} secureTextEntry />
      <Text style={styles.label}>Confirm password</Text>
      <TextInput accessibilityLabel="Confirm password" autoComplete="new-password" style={styles.input} placeholder="Repeat password"
        placeholderTextColor={colors.textMuted} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />

      <PolicyLink />
      <PulsePressable accessibilityRole="checkbox" aria-checked={accepted} disabled={isSubmitting}
        accessibilityLabel="I agree to the terms and acknowledge the privacy policy" style={styles.consent}
        onPress={toggleTerms} onKeyDown={Platform.OS === "web" ? event => {
          if (event.nativeEvent.key !== " ") return;
          event.preventDefault();
          if (!isSubmitting && !event.nativeEvent.repeat) toggleTerms();
        } : undefined}>
        <Text aria-hidden allowFontScaling={false} style={[styles.box, accepted && styles.checked]}>{accepted ? "✓" : ""}</Text>
        <Text style={[textStyles.body, styles.consentLabel]}>I agree to the terms and acknowledge the privacy policy.</Text>
      </PulsePressable>
      {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
      <ActionButton label={isSubmitting ? "Creating account…" : "Create account"} onPress={handleSubmit} disabled={!accepted || isSubmitting} />
      <PulsePressable disabled={isSubmitting} onPress={() => router.dismissTo("/auth/login")} style={styles.link}>
        <Text numberOfLines={1} style={styles.linkText}>Log in instead</Text>
      </PulsePressable>
    </AuthFormScreen>
  );
}
