import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  MobileUser,
  validateMobileNumber,
  validateOtpCode,
} from "../lib/auth";
import { getApiBaseUrl } from "../lib/api";
import { isLocallyRegisteredMobile } from "../lib/session";
import { COLORS } from "../theme/colors";

interface LoginScreenProps {
  onLoginSuccess: (
    user: MobileUser,
    tokens?: { accessToken: string; refreshToken: string }
  ) => void;
  onPressForgotPassword?: () => void;
  onPressRegister?: (accountMode: "B2C" | "B2B") => void;
}

export function LoginScreen({
  onLoginSuccess,
  onPressRegister,
}: LoginScreenProps) {
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [unregisteredPrompt, setUnregisteredPrompt] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSendOtp = async () => {
    setErrorMessage(null);
    setUnregisteredPrompt(false);
    setDevOtpHint(null);

    const validation = validateMobileNumber(mobileNumber);
    if (!validation.valid || !validation.normalized) {
      setErrorMessage(validation.error ?? "Enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = getApiBaseUrl();
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/otp/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mobileNumber: validation.normalized }),
        });
        const payload = (await res.json().catch(() => null)) as {
          registered?: boolean;
          otpToken?: string;
          devOtp?: string;
          error?: string;
        } | null;

        if (!res.ok) {
          setErrorMessage(payload?.error ?? "Unable to send OTP.");
          return;
        }

        if (payload?.registered === false) {
          setUnregisteredPrompt(true);
          return;
        }

        setOtpToken(payload?.otpToken ?? null);
        setDevOtpHint(payload?.devOtp ?? null);
        setOtpSent(true);
        return;
      }

      // Preview/test mode when backend API URL is not configured:
      // 9876543210 or any previously registered number is treated as registered (OTP: 123456).
      const locallyRegistered = await isLocallyRegisteredMobile(
        validation.normalized
      );
      if (locallyRegistered) {
        setDevOtpHint("123456");
        setOtpSent(true);
      } else {
        setUnregisteredPrompt(true);
      }
    } catch {
      const target = getApiBaseUrl() || "backend";
      setErrorMessage(
        `Unable to reach VRShop1 servers (${target}). Please check your connection.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    const mobileCheck = validateMobileNumber(mobileNumber);
    if (!mobileCheck.valid || !mobileCheck.normalized) {
      setErrorMessage(mobileCheck.error ?? "Invalid mobile number.");
      return;
    }

    const otpCheck = validateOtpCode(otp);
    if (!otpCheck.valid || !otpCheck.normalized) {
      setErrorMessage(otpCheck.error ?? "Enter the 6-digit OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = getApiBaseUrl();
      if (apiBase && otpToken) {
        const res = await fetch(`${apiBase}/api/auth/otp/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mobileNumber: mobileCheck.normalized,
            otp: otpCheck.normalized,
            otpToken,
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          user?: MobileUser;
          accessToken?: string;
          refreshToken?: string;
          message?: string;
        } | null;

        if (!res.ok || !data?.user) {
          setErrorMessage(data?.message ?? "Invalid or expired OTP.");
          return;
        }

        onLoginSuccess(
          data.user,
          data.accessToken && data.refreshToken
            ? { accessToken: data.accessToken, refreshToken: data.refreshToken }
            : undefined
        );
        return;
      }

      if (!apiBase && otpCheck.normalized !== "123456") {
        setErrorMessage("Invalid OTP. For test mode, use OTP 123456.");
        return;
      }

      onLoginSuccess({
        id: "session-preview",
        fullName: "Customer",
        email: "",
        mobileNumber: mobileCheck.normalized,
        customerType: "B2C",
      });
    } catch {
      setErrorMessage("Unable to verify OTP right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandHeader}>
            <View style={styles.logoFrame}>
              <Image
                source={require("../../assets/logo.png")}
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityLabel="VRShop1 Logo"
              />
            </View>
            <Text style={styles.brandTitle}>VRShop1</Text>
            <Text style={styles.brandSubtitle}>Mobile Spare Parts</Text>
          </View>

          <View style={styles.card}>

            {errorMessage ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {unregisteredPrompt ? (
              <View style={styles.unregisteredCard}>
                <Text style={styles.unregisteredTitle}>
                  Mobile Number Not Registered
                </Text>
                <Text style={styles.unregisteredText}>
                  We couldn&apos;t find an account for {mobileNumber}. Register now as a Customer or Business Partner.
                </Text>
                <View style={styles.unregisteredActions}>
                  <Pressable
                    onPress={() => onPressRegister?.("B2C")}
                    style={styles.unregBtnPrimary}
                  >
                    <Text style={styles.unregBtnPrimaryText}>
                      Register as Customer
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onPressRegister?.("B2B")}
                    style={styles.unregBtnSecondary}
                  >
                    <Text style={styles.unregBtnSecondaryText}>
                      Register as Business Partner
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Mobile Number</Text>
              <TextInput
                value={mobileNumber}
                onChangeText={(text) => {
                  setMobileNumber(text.replace(/[^0-9]/g, ""));
                  if (errorMessage) setErrorMessage(null);
                  if (unregisteredPrompt) setUnregisteredPrompt(false);
                }}
                placeholder="Enter 10-digit mobile number"
                placeholderTextColor={COLORS.onSurfaceVariant}
                keyboardType="phone-pad"
                maxLength={10}
                editable={!otpSent}
                style={[styles.input, otpSent && styles.inputDisabled]}
                accessibilityLabel="Mobile Number"
              />
            </View>

            {otpSent ? (
              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Enter 6-Digit OTP</Text>
                  <Pressable
                    onPress={() => {
                      setOtpSent(false);
                      setOtp("");
                      setOtpToken(null);
                      setDevOtpHint(null);
                    }}
                    hitSlop={8}
                  >
                    <Text style={styles.linkText}>Change Number</Text>
                  </Pressable>
                </View>
                <TextInput
                  value={otp}
                  onChangeText={(text) => {
                    setOtp(text.replace(/[^0-9]/g, ""));
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="6-digit OTP"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.input}
                  accessibilityLabel="OTP Verification Code"
                />
                {devOtpHint ? (
                  <Text style={styles.devHint}>Dev OTP: {devOtpHint}</Text>
                ) : null}
              </View>
            ) : null}

            <Pressable
              onPress={otpSent ? handleVerifyOtp : handleSendOtp}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                submitting && styles.primaryButtonDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel={otpSent ? "Verify & Sign In" : "Send OTP"}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {otpSent ? "Verify & Sign In" : "Send OTP"}
                </Text>
              )}
            </Pressable>

            {otpSent ? (
              <Pressable
                onPress={handleSendOtp}
                disabled={submitting}
                style={styles.resendBtn}
              >
                <Text style={styles.linkText}>Resend OTP</Text>
              </Pressable>
            ) : null}
            {!getApiBaseUrl() ? (
              <Text style={styles.testHint}>
                Test Registered: 9876543210 (OTP: 123456) · Any other number shows registration options
              </Text>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerPrompt}>New to VRShop1?</Text>
            <View style={styles.registerRow}>
              <Pressable
                onPress={() => onPressRegister?.("B2C")}
                style={styles.secondaryChip}
              >
                <Text style={styles.secondaryChipText}>
                  Register as Customer
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onPressRegister?.("B2B")}
                style={styles.secondaryChip}
              >
                <Text style={styles.secondaryChipText}>
                  Register as Business Partner
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoFrame: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  logoImage: {
    width: 64,
    height: 64,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.onSurface,
    letterSpacing: 0.8,
  },
  brandSubtitle: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    shadowColor: COLORS.onSurface,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  cardSubtitle: {
    marginTop: 4,
    marginBottom: 18,
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  unregisteredCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    gap: 8,
  },
  unregisteredTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  unregisteredText: {
    fontSize: 12,
    color: COLORS.onWarningContainer,
    lineHeight: 17,
  },
  unregisteredActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  unregBtnPrimary: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  unregBtnPrimaryText: {
    color: COLORS.onPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  unregBtnSecondary: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  unregBtnSecondaryText: {
    color: COLORS.onSurface,
    fontSize: 12,
    fontWeight: "700",
  },
  fieldGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
    marginBottom: 6,
  },
  linkText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  inputDisabled: {
    opacity: 0.7,
  },
  devHint: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  primaryButton: {
    marginTop: 6,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonPressed: {
    opacity: 0.9,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: COLORS.onPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  resendBtn: {
    marginTop: 12,
    alignItems: "center",
  },
  testHint: {
    marginTop: 12,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  footer: {
    marginTop: 20,
    alignItems: "center",
  },
  footerPrompt: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    marginBottom: 10,
  },
  registerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  secondaryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
  },
  secondaryChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
});
