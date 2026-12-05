import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MobileUser } from "../lib/auth";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface RegisterScreenProps {
  onBack: () => void;
  onRegistered: (
    user: MobileUser,
    tokens?: { accessToken: string; refreshToken: string }
  ) => void;
  onSwitchToB2B: () => void;
}

export function RegisterScreen({
  onBack,
  onRegistered,
  onSwitchToB2B,
}: RegisterScreenProps) {
  const insets = useSafeAreaInsets();
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSendOtp = () => {
    setError(null);
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      setError("Enter a valid 10-digit mobile number first.");
      return;
    }
    setOtpSent(true);
    setOtpVerified(false);
  };

  const handleVerifyOtp = () => {
    setError(null);
    if (otpCode.trim().length < 4) {
      setError("Enter the 6-digit OTP (use 123456 for demo).");
      return;
    }
    setOtpVerified(true);
  };

  const handleRegister = async () => {
    setError(null);
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = process.env.EXPO_PUBLIC_API_URL;
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            mobileNumber: mobileNumber.trim(),
            email: email.trim().toLowerCase(),
            password,
            accountType: "B2C",
          }),
        });
        const json = (await res.json()) as {
          error?: string;
          user?: MobileUser;
          accessToken?: string;
          refreshToken?: string;
        };
        if (!res.ok) {
          setError(json.error ?? "Unable to register.");
          return;
        }
        if (json.user) {
          onRegistered(
            json.user,
            json.accessToken && json.refreshToken
              ? { accessToken: json.accessToken, refreshToken: json.refreshToken }
              : undefined
          );
          return;
        }
      }

      onRegistered({
        id: "new-b2c-session",
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobileNumber: mobileNumber.trim(),
        customerType: "B2C",
      });
    } catch {
      setError("Network error during registration.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Create Account</Text>
          <Text style={styles.headerSub}>VRShop1 Customer Registration &amp; OTP</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.typeRow}>
          <View style={[styles.typeBtn, styles.typeBtnActive]}>
            <Text style={styles.typeBtnActiveText}>Customer</Text>
          </View>
          <Pressable onPress={onSwitchToB2B} style={styles.typeBtn}>
            <Text style={styles.typeBtnText}>Business Partner</Text>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Ravi Kumar"
            style={styles.input}
          />

          <Text style={styles.label}>Mobile Number (10-digit)</Text>
          <View style={styles.otpRow}>
            <TextInput
              value={mobileNumber}
              onChangeText={(v) => {
                setMobileNumber(v);
                setOtpVerified(false);
              }}
              placeholder="9876543210"
              keyboardType="phone-pad"
              maxLength={10}
              style={[styles.input, styles.otpInputFlex]}
            />
            <Pressable onPress={handleSendOtp} style={styles.otpSendBtn}>
              <Text style={styles.otpSendText}>
                {otpSent ? "Resend OTP" : "Send OTP"}
              </Text>
            </Pressable>
          </View>

          {otpSent ? (
            <View style={styles.otpBox}>
              <Text style={styles.label}>
                Verify Mobile OTP {otpVerified ? "(Verified)" : "(Demo: 123456)"}
              </Text>
              <View style={styles.otpRow}>
                <TextInput
                  value={otpCode}
                  onChangeText={setOtpCode}
                  placeholder="Enter 6-digit OTP"
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, styles.otpInputFlex]}
                />
                <Pressable onPress={handleVerifyOtp} style={styles.otpVerifyBtn}>
                  <Text style={styles.otpVerifyText}>
                    {otpVerified ? "Verified" : "Verify"}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ravi@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            secureTextEntry
            style={styles.input}
          />

          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter password"
            secureTextEntry
            style={styles.input}
          />
        </View>

        <Pressable onPress={onSwitchToB2B} style={styles.b2bLink}>
          <Text style={styles.b2bLinkText}>
            Are you a mobile repair shop or wholesaler? Apply for B2B →
          </Text>
        </Pressable>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={handleRegister}
          disabled={submitting}
          style={styles.submitBtn}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.submitBtnText}>Create Retail Account</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface, marginTop: 4 },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  b2bLink: { alignItems: "center", paddingVertical: 8 },
  b2bLinkText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  typeBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeBtnText: { fontSize: 13, fontWeight: "600", color: COLORS.onSurfaceVariant },
  typeBtnActiveText: { fontSize: 13, fontWeight: "700", color: COLORS.onPrimary },
  otpRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  otpInputFlex: { flex: 1 },
  otpSendBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  otpSendText: { fontSize: 12, fontWeight: "700", color: COLORS.onPrimaryContainer },
  otpBox: { marginTop: 4, gap: 6 },
  otpVerifyBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  otpVerifyText: { fontSize: 12, fontWeight: "700", color: COLORS.onPrimary },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
