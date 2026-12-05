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
import { MobileUser, validateLoginInput } from "../lib/auth";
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
  onPressForgotPassword,
  onPressRegister,
}: LoginScreenProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const validation = validateLoginInput(identifier, password);
    if (!validation.valid || !validation.normalizedIdentifier) {
      setErrorMessage(validation.error ?? "Invalid credentials.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = process.env.EXPO_PUBLIC_API_URL;
      if (apiBase) {
        const response = await fetch(`${apiBase}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: validation.normalizedIdentifier,
            password,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            message?: string;
          } | null;
          setErrorMessage(
            payload?.message ?? "Unable to sign in. Please check your credentials."
          );
          return;
        }

        const data = (await response.json()) as {
          user: MobileUser;
          accessToken?: string;
          refreshToken?: string;
        };
        onLoginSuccess(
          data.user,
          data.accessToken && data.refreshToken
            ? { accessToken: data.accessToken, refreshToken: data.refreshToken }
            : undefined
        );
        return;
      }

      // Preview session before backend API URL is configured: always defaults to B2C retail.
      const isEmail = validation.normalizedIdentifier.includes("@");
      onLoginSuccess({
        id: "session-preview",
        fullName: isEmail
          ? validation.normalizedIdentifier.split("@")[0]
          : "Customer",
        email: isEmail ? validation.normalizedIdentifier : "",
        mobileNumber: isEmail ? "" : validation.normalizedIdentifier,
        customerType: "B2C",
      });
    } catch {
      setErrorMessage(
        "Unable to reach VRCELL POINT servers. Please check your connection."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
                accessibilityLabel="VRCELL POINT Logo"
              />
            </View>
            <Text style={styles.brandTitle}>VRCELL POINT</Text>
            <Text style={styles.brandSubtitle}>
              Mobile Spare Parts • Retail &amp; Wholesale
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>
              Sign in with your email or registered 10-digit mobile number
            </Text>

            {errorMessage ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {infoMessage ? (
              <View style={styles.infoBanner}>
                <Text style={styles.infoText}>{infoMessage}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email or Mobile Number</Text>
              <TextInput
                value={identifier}
                onChangeText={(text) => {
                  setIdentifier(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="e.g. shop@example.com or 9876543210"
                placeholderTextColor={COLORS.onSurfaceVariant}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                style={styles.input}
                accessibilityLabel="Email or Mobile Number"
              />
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <Pressable
                  onPress={() => {
                    if (onPressForgotPassword) {
                      onPressForgotPassword();
                    } else {
                      setInfoMessage(
                        "Password reset OTP will be available once auth service is connected."
                      );
                    }
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.linkText}>Forgot Password?</Text>
                </Pressable>
              </View>
              <View style={styles.passwordWrap}>
                <TextInput
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleSignIn}
                  style={styles.passwordInput}
                  accessibilityLabel="Password"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.toggleBtn}
                  hitSlop={8}
                >
                  <Text style={styles.toggleBtnText}>
                    {showPassword ? "Hide" : "Show"}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Pressable
              onPress={handleSignIn}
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
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>Sign In</Text>
              )}
            </Pressable>

            <View style={styles.b2bNotice}>
              <Text style={styles.b2bNoticeTitle}>B2B Wholesale Access</Text>
              <Text style={styles.b2bNoticeText}>
                Wholesale pricing is unlocked automatically after admin approval of
                your business verification documents.
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerPrompt}>New to VRCELL POINT?</Text>
            <View style={styles.registerRow}>
              <Pressable
                onPress={() => {
                  if (onPressRegister) {
                    onPressRegister("B2C");
                  } else {
                    setInfoMessage("B2C registration flow coming in the auth module.");
                  }
                }}
                style={styles.secondaryChip}
              >
                <Text style={styles.secondaryChipText}>Register Retail (B2C)</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (onPressRegister) {
                    onPressRegister("B2B");
                  } else {
                    setInfoMessage("B2B partner application flow coming in the auth module.");
                  }
                }}
                style={styles.secondaryChip}
              >
                <Text style={styles.secondaryChipText}>Apply Wholesale (B2B)</Text>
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
    shadowOpacity: 0.1,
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
    shadowColor: "#19131F",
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
  infoBanner: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  infoText: {
    color: COLORS.onPrimaryContainer,
    fontSize: 13,
    fontWeight: "600",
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
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingLeft: 14,
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    height: "100%",
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  toggleBtnText: {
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
  b2bNotice: {
    marginTop: 16,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  b2bNoticeTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  b2bNoticeText: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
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
