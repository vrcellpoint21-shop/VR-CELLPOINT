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
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  MobileUser,
  validateMobileNumber,
  validateOtpCode,
} from "../services/auth";
import { getApiBaseUrl } from "../../../shared/api/client";
import { isLocallyRegisteredMobile } from "../../../shared/api/session";
import { COLORS } from "../../../shared/theme/colors";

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
  const { width, height } = useWindowDimensions();
  const isCompact = height < 760 || width < 365;

  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [unregisteredPrompt, setUnregisteredPrompt] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const logoSize = isCompact ? 72 : 84;
  const illustrationWidth = Math.min(width * 0.74, isCompact ? 248 : 288);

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
    <View style={styles.root}>
      {/* Top & Bottom Decorative Wave Shapes */}
      <Image
        source={require("../../../../assets/login-wave-top.png")}
        style={[styles.waveTop, { width, height: Math.round(width * 0.4) }]}
        resizeMode="cover"
        pointerEvents="none"
      />
      <Image
        source={require("../../../../assets/login-wave-bottom.png")}
        style={[styles.waveBottom, { width, height: Math.round(width * 0.24) }]}
        resizeMode="cover"
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              isCompact && styles.scrollContentCompact,
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {/* Branding Section */}
            <View style={styles.brandHeader}>
              <View
                style={[
                  styles.logoFrame,
                  {
                    width: logoSize,
                    height: logoSize,
                    borderRadius: Math.round(logoSize * 0.28),
                  },
                ]}
              >
                <Image
                  source={require("../../../../assets/logo.png")}
                  style={{
                    width: Math.round(logoSize * 0.72),
                    height: Math.round(logoSize * 0.72),
                  }}
                  resizeMode="contain"
                  accessibilityLabel="VRShop1 Logo"
                />
              </View>
              <Text style={[styles.brandTitle, isCompact && styles.brandTitleCompact]}>
                VRShop1
              </Text>
              <Text style={styles.brandSubtitle}>Mobile Spare Parts</Text>
              <View style={styles.brandUnderline} />
            </View>

            {/* Mobile Spare Parts Illustration */}
            <View style={styles.illustrationWrap}>
              <Image
                source={require("../../../../assets/login-spare-parts.png")}
                style={{
                  width: illustrationWidth,
                  height: Math.round(illustrationWidth * (168 / 385)),
                }}
                resizeMode="contain"
                accessibilityLabel="Mobile spare parts illustration"
              />
            </View>

            {/* White Login Card */}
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
                <View style={styles.phoneLabelRow}>
                  <Image
                    source={require("../../../../assets/icon-phone.png")}
                    style={styles.labelIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.label}>Mobile Number</Text>
                </View>

                <View style={[styles.phoneInputBox, otpSent && styles.inputDisabled]}>
                  <View style={styles.countryPicker}>
                    <Text style={styles.countryCode}>+91</Text>
                    <Image
                      source={require("../../../../assets/icon-chevron-down.png")}
                      style={styles.chevronIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.inputDivider} />
                  <TextInput
                    value={mobileNumber}
                    onChangeText={(text) => {
                      setMobileNumber(text.replace(/[^0-9]/g, ""));
                      if (errorMessage) setErrorMessage(null);
                      if (unregisteredPrompt) setUnregisteredPrompt(false);
                    }}
                    placeholder="Enter 10-digit mobile number"
                    placeholderTextColor="#64748B"
                    keyboardType="phone-pad"
                    maxLength={10}
                    editable={!otpSent}
                    returnKeyType="done"
                    onSubmitEditing={handleSendOtp}
                    style={styles.phoneTextInput}
                    accessibilityLabel="Mobile Number"
                  />
                </View>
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
                    placeholderTextColor="#64748B"
                    keyboardType="number-pad"
                    maxLength={6}
                    returnKeyType="done"
                    onSubmitEditing={handleVerifyOtp}
                    style={styles.otpInput}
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
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <View style={styles.primaryBtnContent}>
                    <Image
                      source={require("../../../../assets/icon-send.png")}
                      style={styles.sendIcon}
                      resizeMode="contain"
                    />
                    <Text style={styles.primaryButtonText}>
                      {otpSent ? "Verify & Sign In" : "Send OTP"}
                    </Text>
                  </View>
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
            </View>

            {/* Registration Section */}
            <View style={styles.footer}>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.footerPrompt}>New to VRShop1?</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.registerRow}>
                <Pressable
                  onPress={() => onPressRegister?.("B2C")}
                  style={({ pressed }) => [
                    styles.registerBtn,
                    pressed && styles.registerBtnPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Register as Customer"
                >
                  <Image
                    source={require("../../../../assets/icon-user.png")}
                    style={styles.registerIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.registerBtnText} numberOfLines={2}>
                    {"Register as\nCustomer"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onPressRegister?.("B2B")}
                  style={({ pressed }) => [
                    styles.registerBtn,
                    pressed && styles.registerBtnPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Register as Business Partner"
                >
                  <Image
                    source={require("../../../../assets/icon-store.png")}
                    style={styles.registerIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.registerBtnText} numberOfLines={2}>
                    {"Register as\nBusiness Partner"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F2F6FE",
  },
  waveTop: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  waveBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 20,
  },
  scrollContentCompact: {
    paddingTop: 6,
    paddingBottom: 14,
  },
  brandHeader: {
    alignItems: "center",
  },
  logoFrame: {
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E8EFFB",
    shadowColor: "#1E56D9",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  brandTitleCompact: {
    fontSize: 24,
  },
  brandSubtitle: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: "500",
    color: "#475569",
  },
  brandUnderline: {
    marginTop: 8,
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#1453D6",
  },
  illustrationWrap: {
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 10,
    marginBottom: -4,
    zIndex: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: "#E6EEFA",
    shadowColor: "#1D4ED8",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 20,
    elevation: 5,
    zIndex: 2,
  },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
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
    backgroundColor: "#0B4EDB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  unregBtnPrimaryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  unregBtnSecondary: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  unregBtnSecondaryText: {
    color: "#0F172A",
    fontSize: 12,
    fontWeight: "700",
  },
  fieldGroup: {
    marginBottom: 14,
  },
  phoneLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  labelIcon: {
    width: 18,
    height: 18,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  linkText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0B4EDB",
  },
  phoneInputBox: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  countryPicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  countryCode: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
  },
  chevronIcon: {
    width: 12,
    height: 12,
  },
  inputDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#CBD5E1",
    marginHorizontal: 12,
  },
  phoneTextInput: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    paddingVertical: 0,
  },
  otpInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#0F172A",
  },
  inputDisabled: {
    opacity: 0.7,
  },
  devHint: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "700",
    color: "#0B4EDB",
  },
  primaryButton: {
    marginTop: 4,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#0B4EDB",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0B4EDB",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryButtonPressed: {
    opacity: 0.92,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  sendIcon: {
    width: 18,
    height: 18,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  resendBtn: {
    marginTop: 12,
    alignItems: "center",
  },
  footer: {
    marginTop: 22,
    alignItems: "center",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
    paddingHorizontal: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#CBD5E1",
  },
  footerPrompt: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
  },
  registerRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  registerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E3EEFF",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 58,
  },
  registerBtnPressed: {
    opacity: 0.88,
  },
  registerIcon: {
    width: 22,
    height: 22,
  },
  registerBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: "#0F294A",
    lineHeight: 17,
  },
});
