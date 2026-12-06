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

type AccountTab = "B2C" | "B2B";
type Step = "form" | "otp";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

// ─── OTP digit-box sub-component ────────────────────────────────────────────
interface OtpBoxesProps {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

function OtpBoxes({ value, onChange, disabled }: OtpBoxesProps) {
  const inputs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  const handleKey = (index: number, char: string) => {
    // Accept only digits
    if (!/^\d$/.test(char)) return;
    const next = value.slice(0, index) + char + value.slice(index + 1);
    onChange(next);
    if (index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleDelete = (index: number) => {
    if (value[index]) {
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
        const filled = digit.length > 0;
        return (
          <TextInput
            key={i}
            ref={(r) => {
              inputs.current[i] = r;
            }}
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
            style={[otpStyles.box, filled && otpStyles.boxFilled]}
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

// ─── Countdown timer hook ────────────────────────────────────────────────────
function useCountdown(initialSeconds: number, active: boolean) {
  const [seconds, setSeconds] = useState(initialSeconds);
  useEffect(() => {
    if (!active) return;
    setSeconds(initialSeconds);
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active, initialSeconds]);
  return seconds;
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export function RegisterScreen({
  onBack,
  onRegistered,
  onSwitchToB2B,
}: RegisterScreenProps) {
  const insets = useSafeAreaInsets();

  // Step 1 — form fields
  const [tab, setTab] = useState<AccountTab>("B2C");
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2 — OTP
  const [step, setStep] = useState<Step>("form");
  const [otp, setOtp] = useState("      "); // 6 spaces = empty boxes
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [resendActive, setResendActive] = useState(false);
  const countdown = useCountdown(RESEND_SECONDS, resendActive);

  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const apiBase = process.env.EXPO_PUBLIC_API_URL ?? "";

  // ── Validate form before sending OTP ────────────────────────────────────
  const validateForm = (): string | null => {
    if (fullName.trim().length < 2) return "Enter your full name.";
    if (!/^\d{10}$/.test(mobileNumber.trim())) return "Enter a valid 10-digit mobile number.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
    if (password.length < 6) return "Password must be at least 6 characters.";
    if (password !== confirmPassword) return "Passwords do not match.";
    return null;
  };

  // ── Send OTP ─────────────────────────────────────────────────────────────
  const handleSendOtp = useCallback(async () => {
    setError(null);
    const formError = validateForm();
    if (formError) { setError(formError); return; }

    setSending(true);
    try {
      if (apiBase) {
        // For registration, the mobile may not be in the DB yet —
        // we still call the OTP send endpoint; if the number is unregistered
        // the API returns registered:false and we proceed to register directly.
        const res = await fetch(`${apiBase}/api/auth/otp/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mobileNumber: mobileNumber.trim() }),
        });
        const json = (await res.json()) as {
          registered?: boolean;
          otpToken?: string;
          devOtp?: string;
          error?: string;
        };
        if (!res.ok && json.error) { setError(json.error); return; }
        // registered:false means new account — we still move to OTP step
        // (server will sign an OTP token even for new numbers in a real impl;
        // here we show the OTP step and register on verify)
        if (json.otpToken) setOtpToken(json.otpToken);
      }
      setStep("otp");
      setOtp("      ");
      setResendActive(true);
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setSending(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, fullName, mobileNumber, email, password, confirmPassword]);

  // ── Resend OTP ───────────────────────────────────────────────────────────
  const handleResend = useCallback(async () => {
    if (countdown > 0) return;
    setError(null);
    setOtp("      ");
    setSending(true);
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/otp/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mobileNumber: mobileNumber.trim() }),
        });
        const json = (await res.json()) as { otpToken?: string; error?: string };
        if (json.otpToken) setOtpToken(json.otpToken);
      }
      setResendActive((v) => !v); // toggle to re-trigger countdown
    } catch {
      setError("Network error while resending OTP.");
    } finally {
      setSending(false);
    }
  }, [apiBase, countdown, mobileNumber]);

  // ── Verify OTP + Register ────────────────────────────────────────────────
  const handleVerifyAndRegister = useCallback(async () => {
    setError(null);
    const digits = otp.replace(/ /g, "");
    if (digits.length < OTP_LENGTH) {
      setError("Enter all 6 OTP digits.");
      return;
    }

    setSubmitting(true);
    try {
      if (apiBase) {
        // If we have an otpToken, verify it first
        if (otpToken) {
          const verifyRes = await fetch(`${apiBase}/api/auth/otp/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mobileNumber: mobileNumber.trim(),
              otp: digits,
              otpToken,
            }),
          });
          const verifyJson = (await verifyRes.json()) as {
            error?: string;
            message?: string;
          };
          if (!verifyRes.ok) {
            setError(verifyJson.error ?? verifyJson.message ?? "Invalid OTP.");
            return;
          }
        }

        // Register the account
        const regRes = await fetch(`${apiBase}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            mobileNumber: mobileNumber.trim(),
            email: email.trim().toLowerCase(),
            password,
            accountType: tab,
          }),
        });
        const regJson = (await regRes.json()) as {
          error?: string;
          user?: MobileUser;
          accessToken?: string;
          refreshToken?: string;
        };
        if (!regRes.ok) {
          setError(regJson.error ?? "Unable to create account.");
          return;
        }
        if (regJson.user) {
          onRegistered(
            regJson.user,
            regJson.accessToken && regJson.refreshToken
              ? { accessToken: regJson.accessToken, refreshToken: regJson.refreshToken }
              : undefined
          );
          return;
        }
      }

      // Offline / no API — proceed directly
      onRegistered({
        id: `new-${tab.toLowerCase()}`,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobileNumber: mobileNumber.trim(),
        customerType: tab === "B2B" ? "B2B_APPLICANT" : "B2C",
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [apiBase, otp, otpToken, mobileNumber, fullName, email, password, tab, onRegistered]);

  // ── Tab switch redirects B2B to the dedicated screen ────────────────────
  const handleTabPress = (t: AccountTab) => {
    if (t === "B2B") { onSwitchToB2B(); return; }
    setTab(t);
  };

  const mm = String(Math.floor(countdown / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={step === "otp" ? () => setStep("form") : onBack}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Create Account</Text>
          <Text style={styles.headerSub}>Register &amp; verify mobile OTP</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Account-type tabs */}
        <View style={styles.tabRow}>
          {(["B2C", "B2B"] as AccountTab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => handleTabPress(t)}
              style={[styles.tab, tab === t && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === "B2C" ? "Customer" : "Business Partner"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Error banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {step === "form" ? (
          /* ── Step 1: Registration form ─────────────────────────────── */
          <View style={styles.card}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g. Ravi Kumar"
              style={styles.input}
              returnKeyType="next"
            />

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              value={mobileNumber}
              onChangeText={(v) => setMobileNumber(v.replace(/\D/g, "").slice(0, 10))}
              placeholder="9876543210"
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
              returnKeyType="next"
            />

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="ravi@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              returnKeyType="next"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry
              style={styles.input}
              returnKeyType="next"
            />

            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleSendOtp}
            />
          </View>
        ) : (
          /* ── Step 2: OTP verification ─────────────────────────────── */
          <View style={styles.card}>
            <View style={styles.otpHeader}>
              <Text style={styles.otpTitle}>6-Digit OTP Verification</Text>
              <Text style={[styles.countdown, countdown === 0 && styles.countdownExpired]}>
                {countdown > 0 ? `${mm}:${ss}` : "Expired"}
              </Text>
            </View>

            <OtpBoxes value={otp} onChange={setOtp} disabled={submitting} />

            <Pressable
              onPress={handleResend}
              disabled={countdown > 0 || sending}
              style={styles.resendRow}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.resendText,
                  countdown > 0 && styles.resendTextDisabled,
                ]}
              >
                {sending ? "Sending…" : "Didn't receive code? Resend OTP"}
              </Text>
            </Pressable>
          </View>
        )}

        <Pressable onPress={onSwitchToB2B} style={styles.b2bLink}>
          <Text style={styles.b2bLinkText}>
            Are you a mobile repair shop or wholesaler? Apply for B2B →
          </Text>
        </Pressable>
      </ScrollView>

      {/* Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        {step === "form" ? (
          <Pressable
            onPress={handleSendOtp}
            disabled={sending}
            style={styles.primaryBtn}
            accessibilityRole="button"
          >
            {sending ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>Send OTP to Mobile</Text>
            )}
          </Pressable>
        ) : (
          <Pressable
            onPress={handleVerifyAndRegister}
            disabled={submitting}
            style={[
              styles.primaryBtn,
              otp.trim().length < OTP_LENGTH && styles.primaryBtnDim,
            ]}
            accessibilityRole="button"
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>Verify &amp; Create Account</Text>
            )}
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
  tabRow: { flexDirection: "row", gap: 10 },
  tab: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  tabTextActive: { color: COLORS.onPrimary },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: COLORS.onErrorContainer, fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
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
  otpTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  countdown: { fontSize: 15, fontWeight: "800", color: COLORS.primary },
  countdownExpired: { color: COLORS.error },
  resendRow: { alignItems: "center", paddingTop: 4 },
  resendText: { fontSize: 13, fontWeight: "600", color: COLORS.primary },
  resendTextDisabled: { color: COLORS.onSurfaceVariant },
  b2bLink: { alignItems: "center", paddingVertical: 6 },
  b2bLinkText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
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
