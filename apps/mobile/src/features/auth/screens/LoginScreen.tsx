import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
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
} from "../services/auth";
import { getApiBaseUrl } from "../../../shared/api/client";
import { useKeyboardHeight } from "../../../shared/hooks/useKeyboardVisible";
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
  onPressForgotPassword,
  onPressRegister,
}: LoginScreenProps) {
  const { width, height } = useWindowDimensions();
  const isCompact = height < 760 || width < 365;
  const keyboardHeight = useKeyboardHeight();

  const passwordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showUnregisteredModal, setShowUnregisteredModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const logoSize = isCompact ? 72 : 84;
  const illustrationWidth = Math.min(width * 0.74, isCompact ? 248 : 288);

  const handleLogin = async () => {
    setErrorMessage(null);

    const validation = validateMobileNumber(mobileNumber);
    if (!validation.valid || !validation.normalized) {
      setErrorMessage(validation.error ?? "Enter a valid 10-digit mobile number.");
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setErrorMessage("API server URL is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: validation.normalized,
          password,
          loginScope: "B2C",
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        registered?: boolean;
        user?: MobileUser;
        accessToken?: string;
        refreshToken?: string;
        message?: string;
        error?: string;
      } | null;

      if (res.status === 404 || data?.registered === false) {
        setShowUnregisteredModal(true);
        return;
      }

      if (!res.ok || !data?.user) {
        setErrorMessage(
          data?.message ?? data?.error ?? "Invalid mobile number or password."
        );
        return;
      }

      onLoginSuccess(
        data.user,
        data.accessToken && data.refreshToken
          ? { accessToken: data.accessToken, refreshToken: data.refreshToken }
          : undefined
      );
    } catch {
      setErrorMessage(
        `Unable to reach VR Mall servers (${apiBase}). Please check your connection.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Top & Bottom Decorative Wave Shapes */}
      <Image
        source={require("../../../../assets/auth/login-wave-top.png")}
        style={[styles.waveTop, { width, height: Math.round(width * 0.4) }]}
        resizeMode="cover"
        pointerEvents="none"
      />
      <Image
        source={require("../../../../assets/auth/login-wave-bottom.png")}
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
              keyboardHeight > 0 && { paddingBottom: keyboardHeight + 24 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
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
                  source={require("../../../../assets/branding/logo.png")}
                  style={{
                    width: Math.round(logoSize * 0.72),
                    height: Math.round(logoSize * 0.72),
                  }}
                  resizeMode="contain"
                  accessibilityLabel="VR Mall Logo"
                />
              </View>
              <Text style={[styles.brandTitle, isCompact && styles.brandTitleCompact]}>
                VR Mall
              </Text>
              <Text style={styles.brandSubtitle}>Mobile Spare Parts</Text>
              <View style={styles.brandUnderline} />
            </View>

            {/* Mobile Spare Parts Illustration */}
            <View style={styles.illustrationWrap}>
              <Image
                source={require("../../../../assets/auth/login-spare-parts.png")}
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

              <View style={styles.fieldGroup}>
                <View style={styles.phoneLabelRow}>
                  <Image
                    source={require("../../../../assets/icons/icon-phone.png")}
                    style={styles.labelIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.label}>Mobile Number</Text>
                </View>

                <View style={styles.phoneInputBox}>
                  <View style={styles.countryPicker}>
                    <Text style={styles.countryCode}>+91</Text>
                    <Image
                      source={require("../../../../assets/icons/icon-chevron-down.png")}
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
                    }}
                    placeholder="Enter 10-digit mobile number"
                    placeholderTextColor="#64748B"
                    keyboardType="phone-pad"
                    maxLength={10}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    style={styles.phoneTextInput}
                    accessibilityLabel="Mobile Number"
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Password</Text>
                  <Pressable
                    onPress={() => onPressForgotPassword?.()}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Forgot Password"
                  >
                    <Text style={styles.linkText}>Forgot Password?</Text>
                  </Pressable>
                </View>
                <View style={styles.passwordInputBox}>
                  <TextInput
                    ref={passwordRef}
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Enter your password"
                    placeholderTextColor="#64748B"
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                    style={styles.passwordTextInput}
                    accessibilityLabel="Password"
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                    style={styles.eyeBtn}
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  >
                    <FontAwesome5
                      name={showPassword ? "eye-slash" : "eye"}
                      size={15}
                      color="#64748B"
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={handleLogin}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.primaryButtonPressed,
                  submitting && styles.primaryButtonDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Sign In"
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Sign In</Text>
                )}
              </Pressable>
            </View>

            {/* Registration Section */}
            <View style={styles.footer}>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.footerPrompt}>New to VR Mall?</Text>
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
                  accessibilityLabel="Create Customer Account"
                >
                  <Image
                    source={require("../../../../assets/icons/icon-user.png")}
                    style={styles.registerIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.registerBtnText} numberOfLines={2}>
                    {"Create Customer\nAccount"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onPressRegister?.("B2B")}
                  style={({ pressed }) => [
                    styles.registerBtn,
                    pressed && styles.registerBtnPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Apply as Business Partner"
                >
                  <Image
                    source={require("../../../../assets/icons/icon-store.png")}
                    style={styles.registerIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.registerBtnText} numberOfLines={2}>
                    {"Apply as Business\nPartner"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <Modal
        visible={showUnregisteredModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUnregisteredModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Mobile Number Not Registered</Text>
            <Text style={styles.modalBody}>
              Your mobile number is not registered. Would you like to create a new customer account?
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setShowUnregisteredModal(false)}
                style={styles.modalBtnCancel}
                accessibilityRole="button"
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setShowUnregisteredModal(false);
                  onPressRegister?.("B2C");
                }}
                style={styles.modalBtnPrimary}
                accessibilityRole="button"
              >
                <Text style={styles.modalBtnPrimaryText}>Register Now</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  passwordInputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingLeft: 14,
    paddingRight: 10,
  },
  passwordTextInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: "#0F172A",
    paddingVertical: 0,
  },
  eyeBtn: {
    padding: 8,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
    color: "#475569",
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalBtnCancel: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnCancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
  },
  modalBtnPrimary: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#0B4EDB",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnPrimaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
