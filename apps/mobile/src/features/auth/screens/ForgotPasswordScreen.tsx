import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { getApiBaseUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";

interface ForgotPasswordScreenProps {
  onBack: () => void;
  onDone?: () => void; // called after successful reset so parent can redirect to login
}

type Step = "identifier" | "otp" | "password" | "done";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

// â”€â”€â”€ OTP digit boxes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface OtpBoxesProps {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

function OtpBoxes({ value, onChange, disabled }: OtpBoxesProps) {
  const inputs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  const handleKey = (index: number, char: string) => {
    if (!/^\d$/.test(char)) return;
    const next = value.slice(0, index) + char + value.slice(index + 1);
    onChange(next);
    if (index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handleDelete = (index: number) => {
    if (value[index]?.trim()) {
      onChange(value.slice(0, index) + " " + value.slice(index + 1));
    } else if (index > 0) {
      inputs.current[index - 1]?.focus();
      onChange(value.slice(0, index - 1) + " " + value.slice(index));
    }
  };

  return (
    <View style={otpStyles.row}>
      {Array.from({ length: OTP_LENGTH }).map((_, i) => {
        const digit = value[i]?.trim() ?? "";
        return (
          <TextInput
            key={i}
            ref={(r) => { inputs.current[i] = r; }}
            value={digit}
            onChangeText={(t) => {
              const last = t.replace(/\D/g, "").slice(-1);
              if (last) handleKey(i, last);
            }}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === "Backspace") handleDelete(i);
            }}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            editable={!disabled}
            style={[otpStyles.box, digit && otpStyles.boxFilled]}
            accessibilityLabel={`OTP digit ${i + 1}`}
          />
        );
      })}
    </View>
  );
}

const otpStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, justifyContent: "center" },
  box: {
    width: 46,
    height: 54,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  boxFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
    color: COLORS.onPrimaryContainer,
  },
});

// â”€â”€â”€ Countdown hook â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function useCountdown(seconds: number, active: boolean) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    if (!active) return;
    setRemaining(seconds);
    const id = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) { clearInterval(id); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active, seconds]);
  return remaining;
}

// â”€â”€â”€ Main screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function ForgotPasswordScreen({ onBack, onDone }: ForgotPasswordScreenProps) {
  const insets = useSafeAreaInsets();
  const apiBase = getApiBaseUrl();

  const [step, setStep] = useState<Step>("identifier");

  // Step 1
  const [identifier, setIdentifier] = useState("");
  // Step 2
  const [otp, setOtp] = useState("      ");
  const [resetToken, setResetToken] = useState("");
  const [mobileHint, setMobileHint] = useState("");
  const [resendActive, setResendActive] = useState(false);
  const countdown = useCountdown(RESEND_SECONDS, resendActive);
  // Step 3
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmedToken, setConfirmedToken] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mm = String(Math.floor(countdown / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");

  // â”€â”€ Step 1: Request OTP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleRequestOtp = useCallback(async () => {
    setError(null);
    if (identifier.trim().length < 3) {
      setError("Enter your registered email or 10-digit mobile number.");
      return;
    }
    setLoading(true);
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "request", identifier: identifier.trim() }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          resetToken?: string;
          mobileHint?: string;
          message?: string;
          error?: string;
        };
        if (!res.ok) { setError(json.error ?? "Unable to send OTP."); return; }
        setResetToken(json.resetToken ?? "");
        setMobileHint(json.mobileHint ?? "");
      }
      setOtp("      ");
      setStep("otp");
      setResendActive(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, identifier]);

  // â”€â”€ Resend OTP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleResend = useCallback(async () => {
    if (countdown > 0) return;
    setError(null);
    setOtp("      ");
    setLoading(true);
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "request", identifier: identifier.trim() }),
        });
        const json = (await res.json()) as { resetToken?: string };
        if (json.resetToken) setResetToken(json.resetToken);
      }
      setResendActive((v) => !v);
    } catch {
      setError("Network error resending OTP.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, countdown, identifier]);

  // â”€â”€ Step 2: Verify OTP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleVerifyOtp = useCallback(async () => {
    setError(null);
    const digits = otp.replace(/ /g, "");
    if (digits.length < OTP_LENGTH) { setError("Enter all 6 OTP digits."); return; }

    setLoading(true);
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "verify",
            identifier: identifier.trim(),
            otp: digits,
            resetToken,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          confirmedToken?: string;
          error?: string;
        };
        if (!res.ok) { setError(json.error ?? "Invalid OTP."); return; }
        setConfirmedToken(json.confirmedToken ?? "");
      }
      setNewPassword("");
      setConfirmPassword("");
      setStep("password");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, otp, identifier, resetToken]);

  // â”€â”€ Step 3: Reset password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleResetPassword = useCallback(async () => {
    setError(null);
    if (newPassword.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }

    setLoading(true);
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reset",
            identifier: identifier.trim(),
            confirmedToken,
            newPassword,
          }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
        if (!res.ok) { setError(json.error ?? "Unable to reset password."); return; }
      }
      setStep("done");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, newPassword, confirmPassword, identifier, confirmedToken]);

  // â”€â”€ Step back â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleBack = () => {
    if (step === "otp") { setStep("identifier"); return; }
    if (step === "password") { setStep("otp"); return; }
    if (step === "done") { onDone?.(); onBack(); return; }
    onBack();
  };

  // â”€â”€ Step indicator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const STEP_LABELS = ["Identify", "Verify OTP", "New Password"];
  const currentStepIndex =
    step === "identifier" ? 0 : step === "otp" ? 1 : step === "password" ? 2 : 2;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Reset Password</Text>
          <Text style={styles.headerSub}>Recover your VRShop1 account</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Progress steps */}
        {step !== "done" ? (
          <View style={styles.stepRow}>
            {STEP_LABELS.map((label, i) => {
              const done = i < currentStepIndex;
              const active = i === currentStepIndex;
              return (
                <React.Fragment key={i}>
                  <View style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepDot,
                        done && styles.stepDotDone,
                        active && styles.stepDotActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepDotText,
                          (done || active) && styles.stepDotTextActive,
                        ]}
                      >
                        {done ? "âœ“" : String(i + 1)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        active && styles.stepLabelActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </View>
                  {i < STEP_LABELS.length - 1 ? (
                    <View style={[styles.stepLine, done && styles.stepLineDone]} />
                  ) : null}
                </React.Fragment>
              );
            })}
          </View>
        ) : null}

        {/* Error */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* â”€â”€ Step 1: Enter identifier â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === "identifier" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Enter registered contact</Text>
            <Text style={styles.cardSub}>
              We'll send a 6-digit OTP to your registered mobile number.
            </Text>
            <Text style={styles.label}>Email or 10-digit Mobile Number</Text>
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="shop@example.com or 9876543210"
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="done"
              onSubmitEditing={handleRequestOtp}
              style={styles.input}
            />
          </View>
        ) : null}

        {/* â”€â”€ Step 2: OTP verification â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === "otp" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Enter OTP</Text>
            <Text style={styles.cardSub}>
              {mobileHint
                ? `A 6-digit code was sent to the mobile ending ****${mobileHint}.`
                : "A 6-digit code was sent to your registered mobile number."}
            </Text>
            <View style={styles.otpHeader}>
              <Text style={styles.otpLabel}>6-digit OTP</Text>
              <Text
                style={[
                  styles.countdown,
                  countdown === 0 && styles.countdownExpired,
                ]}
              >
                {countdown > 0 ? `${mm}:${ss}` : "Expired"}
              </Text>
            </View>
            <OtpBoxes value={otp} onChange={setOtp} disabled={loading} />
            <Pressable
              onPress={handleResend}
              disabled={countdown > 0 || loading}
              style={styles.resendRow}
            >
              <Text
                style={[
                  styles.resendText,
                  countdown > 0 && styles.resendTextDisabled,
                ]}
              >
                {loading ? "Sendingâ€¦" : "Didn't receive? Resend OTP"}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* â”€â”€ Step 3: New password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === "password" ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Set new password</Text>
            <Text style={styles.cardSub}>Choose a strong password of at least 6 characters.</Text>
            <Text style={styles.label}>New Password</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry
              style={styles.input}
              returnKeyType="next"
            />
            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              secureTextEntry
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleResetPassword}
            />
          </View>
        ) : null}

        {/* â”€â”€ Done state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {step === "done" ? (
          <View style={styles.doneCard}>
            <View style={styles.doneIcon}>
              <Text style={styles.doneIconGlyph}>âœ“</Text>
            </View>
            <Text style={styles.doneTitle}>Password Reset Successfully</Text>
            <Text style={styles.doneSub}>
              Your new password is active. Sign in with your updated credentials.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        {step === "identifier" ? (
          <Pressable
            onPress={handleRequestOtp}
            disabled={loading}
            style={styles.primaryBtn}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>Send OTP</Text>
            )}
          </Pressable>
        ) : step === "otp" ? (
          <Pressable
            onPress={handleVerifyOtp}
            disabled={loading}
            style={[
              styles.primaryBtn,
              otp.trim().length < OTP_LENGTH && styles.primaryBtnDim,
            ]}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>Verify OTP</Text>
            )}
          </Pressable>
        ) : step === "password" ? (
          <Pressable
            onPress={handleResetPassword}
            disabled={loading}
            style={styles.primaryBtn}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>Reset Password</Text>
            )}
          </Pressable>
        ) : (
          <Pressable
            onPress={() => { onDone?.(); onBack(); }}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Back to Sign In</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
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

  // Step indicator
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  stepItem: { alignItems: "center", gap: 4 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: { backgroundColor: COLORS.primary },
  stepDotDone: { backgroundColor: COLORS.success },
  stepDotText: { fontSize: 12, fontWeight: "700", color: COLORS.onSurfaceVariant },
  stepDotTextActive: { color: "#fff" },
  stepLabel: { fontSize: 10, fontWeight: "600", color: COLORS.onSurfaceVariant },
  stepLabelActive: { color: COLORS.primary },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.outlineVariant,
    marginBottom: 14,
    marginHorizontal: 4,
  },
  stepLineDone: { backgroundColor: COLORS.success },

  // Error
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: COLORS.onErrorContainer, fontSize: 13, fontWeight: "600" },

  // Cards
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  cardSub: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.onSurfaceVariant },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  otpHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  otpLabel: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  countdown: { fontSize: 15, fontWeight: "800", color: COLORS.primary },
  countdownExpired: { color: COLORS.error },
  resendRow: { alignItems: "center" },
  resendText: { fontSize: 13, fontWeight: "600", color: COLORS.primary },
  resendTextDisabled: { color: COLORS.onSurfaceVariant },

  // Done
  doneCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 14,
    padding: 24,
    borderWidth: 1.5,
    borderColor: COLORS.success,
    alignItems: "center",
    gap: 10,
  },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
  },
  doneIconGlyph: { fontSize: 24, fontWeight: "900", color: "#fff" },
  doneTitle: { fontSize: 18, fontWeight: "800", color: COLORS.onSuccessContainer },
  doneSub: {
    fontSize: 13,
    color: COLORS.onSuccessContainer,
    textAlign: "center",
    lineHeight: 18,
  },

  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDim: { opacity: 0.6 },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
