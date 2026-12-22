import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MobileUser } from "../services/auth";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { getApiBaseUrl } from "../../../shared/api/client";
import { saveRegisteredMobile } from "../../../shared/api/session";
import {
  useKeyboardHeight,
  useKeyboardVisible,
} from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

interface RegisterScreenProps {
  onBack: () => void;
  onRegistered: (
    user: MobileUser,
    tokens?: { accessToken: string; refreshToken: string }
  ) => void;
  onSwitchToB2B: () => void;
}

type Step = "form" | "otp" | "password";

const OTP_LENGTH = 4;
const RESEND_SECONDS = 60;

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
    if (index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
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
        const filled = digit.length > 0;
        return (
          <TextInput
            key={i}
            ref={(r) => {
              inputs.current[i] = r;
            }}
            value={digit}
            onChangeText={(t) => {
              const cleaned = t.replace(/\D/g, "");
              if (cleaned.length > 1) {
                const chars = value.split("");
                for (let k = 0; k < cleaned.length && i + k < OTP_LENGTH; k++) {
                  chars[i + k] = cleaned[k];
                }
                onChange(chars.join("").slice(0, OTP_LENGTH).padEnd(OTP_LENGTH, " "));
                const nextIdx = Math.min(i + cleaned.length, OTP_LENGTH - 1);
                inputs.current[nextIdx]?.focus();
                return;
              }
              const last = cleaned.slice(-1);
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
  row: { flexDirection: "row", gap: 8, justifyContent: "center" },
  box: {
    width: 44,
    height: 52,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  boxFilled: {
    borderColor: "#0B4EDB",
    backgroundColor: "#E4EEFF",
    color: "#0B4EDB",
  },
});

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

export function RegisterScreen({
  onBack,
  onRegistered,
  onSwitchToB2B,
}: RegisterScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const keyboardVisible = useKeyboardVisible();
  const keyboardHeight = useKeyboardHeight();

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const mobileRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const pinRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const cityRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const stateRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const districtRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const addressRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const confirmPasswordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Step 1 — Customer registration fields
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [lookingUpPin, setLookingUpPin] = useState(false);

  // Step 2 — OTP
  const [step, setStep] = useState<Step>("form");
  const [otp, setOtp] = useState("    ");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpVerifiedToken, setOtpVerifiedToken] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendActive, setResendActive] = useState(false);
  const countdown = useCountdown(RESEND_SECONDS, resendActive);

  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const apiBase = getApiBaseUrl();

  // Auto-fill City / State / District when 6-digit pincode is entered
  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) return;
    let cancelled = false;
    setLookingUpPin(true);
    fetch(`https://api.postalpincode.in/pincode/${pincode}`)
      .then(async (res) => {
        const data = (await res.json()) as Array<{
          Status?: string;
          PostOffice?: Array<{
            Name?: string;
            Block?: string;
            District?: string;
            State?: string;
          }>;
        }>;
        if (cancelled) return;
        const first = data?.[0];
        if (first?.Status === "Success" && first.PostOffice?.[0]) {
          const po = first.PostOffice[0];
          const town =
            po.Block && po.Block !== "NA"
              ? po.Block
              : po.District || po.Name || "";
          setCity((prev) => prev || town);
          setStateName((prev) => prev || po.State || "");
          setDistrict((prev) => prev || po.District || "");
        }
      })
      .catch(() => {
        // Offline or network failure — user can still enter manually
      })
      .finally(() => {
        if (!cancelled) setLookingUpPin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pincode]);

  const validateForm = (): string | null => {
    if (fullName.trim().length < 2) return "Enter your full name.";
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      return "Enter a valid 10-digit mobile number.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Enter a valid email address.";
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      return "Enter a valid 6-digit pincode.";
    }
    if (city.trim().length < 2 || stateName.trim().length < 2) {
      return "Enter your City / Town and State.";
    }
    if (addressLine.trim().length < 5) {
      return "Enter your complete address.";
    }
    return null;
  };

  const handleSendOtp = useCallback(async () => {
    setError(null);
    const formError = validateForm();
    if (formError) {
      setError(formError);
      return;
    }

    if (!apiBase) {
      setError("API server URL is not configured.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobileNumber: mobileNumber.trim(),
          purpose: "register",
        }),
      });
      const json = (await res.json()) as {
        registered?: boolean;
        otpToken?: string;
        devOtp?: string;
        error?: string;
      };
      if (!res.ok && json.error) {
        setError(json.error);
        return;
      }
      if (json.otpToken) setOtpToken(json.otpToken);
      setDevOtpHint(json.devOtp ?? null);
      setStep("otp");
      setOtp("    ");
      setResendActive(true);
    } catch {
      setError(`Unable to reach server (${apiBase}). Check Wi-Fi and EXPO_PUBLIC_API_URL.`);
    } finally {
      setSending(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, fullName, mobileNumber, email, password, confirmPassword, pincode, city, stateName, addressLine]);

  const handleResend = useCallback(async () => {
    if (countdown > 0) return;
    if (!apiBase) {
      setError("API server URL is not configured.");
      return;
    }
    setError(null);
    setOtp("    ");
    setSending(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobileNumber: mobileNumber.trim(),
          purpose: "register",
        }),
      });
      const json = (await res.json()) as {
        otpToken?: string;
        devOtp?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Unable to resend OTP.");
        return;
      }
      if (json.otpToken) setOtpToken(json.otpToken);
      setDevOtpHint(json.devOtp ?? null);
      setResendActive((v) => !v);
    } catch {
      setError("Network error while resending OTP.");
    } finally {
      setSending(false);
    }
  }, [apiBase, countdown, mobileNumber]);

  const handleVerifyOtp = useCallback(async () => {
    setError(null);
    const digits = otp.replace(/ /g, "");
    if (digits.length < OTP_LENGTH) {
      setError(`Enter all ${OTP_LENGTH} OTP digits.`);
      return;
    }
    if (!apiBase || !otpToken) {
      setError("OTP session expired. Please request a new OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const verifyRes = await fetch(`${apiBase}/api/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobileNumber: mobileNumber.trim(),
          otp: digits,
          otpToken,
          purpose: "register",
        }),
      });
      const verifyJson = (await verifyRes.json()) as {
        verified?: boolean;
        otpVerifiedToken?: string;
        error?: string;
        message?: string;
      };
      if (!verifyRes.ok || !verifyJson.otpVerifiedToken) {
        setError(verifyJson.error ?? verifyJson.message ?? "Invalid OTP.");
        return;
      }

      setOtpVerifiedToken(verifyJson.otpVerifiedToken);
      setStep("password");
    } catch {
      setError(`Unable to reach server (${apiBase}). Please try again.`);
    } finally {
      setSubmitting(false);
    }
  }, [apiBase, otp, otpToken, mobileNumber]);

  const handleCompleteRegistration = useCallback(async () => {
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!apiBase || !otpVerifiedToken) {
      setError("OTP verification expired. Please verify your mobile number again.");
      return;
    }

    setSubmitting(true);
    try {
      const regRes = await fetch(`${apiBase}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          password,
          otpVerifiedToken,
          ...(email.trim() ? { email: email.trim().toLowerCase() } : {}),
          accountType: "B2C",
          addressDetails: {
            postalCode: pincode.trim(),
            city: city.trim(),
            state: stateName.trim(),
            district: district.trim() || undefined,
            line1: addressLine.trim(),
          },
        }),
      });
      const regJson = (await regRes.json()) as {
        error?: string;
        user?: MobileUser;
        accessToken?: string;
        refreshToken?: string;
      };
      if (!regRes.ok || !regJson.user) {
        setError(regJson.error ?? "Unable to create account.");
        return;
      }
      await saveRegisteredMobile(mobileNumber.trim());
      onRegistered(
        regJson.user,
        regJson.accessToken && regJson.refreshToken
          ? { accessToken: regJson.accessToken, refreshToken: regJson.refreshToken }
          : undefined
      );
    } catch {
      setError(`Unable to reach server (${apiBase}). Please try again.`);
    } finally {
      setSubmitting(false);
    }
  }, [
    apiBase,
    otpVerifiedToken,
    mobileNumber,
    fullName,
    email,
    password,
    confirmPassword,
    pincode,
    city,
    stateName,
    district,
    addressLine,
    onRegistered,
  ]);

  const mm = String(Math.floor(countdown / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");
  const otpDigitsCount = otp.replace(/ /g, "").length;

  return (
    <View style={styles.root}>
      {/* Top & Bottom Decorative Wave Shapes */}
      <Image
        source={require("../../../../assets/login-wave-top.png")}
        style={[
          styles.waveTop,
          { width, height: Math.round(width * 0.38), transform: [{ scaleX: -1 }] },
        ]}
        resizeMode="cover"
        pointerEvents="none"
      />
      <Image
        source={require("../../../../assets/login-wave-bottom.png")}
        style={[styles.waveBottom, { width, height: Math.round(width * 0.22) }]}
        resizeMode="cover"
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              keyboardHeight > 0 && { paddingBottom: keyboardHeight + 32 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            showsVerticalScrollIndicator={false}
          >
            {/* Top Bar + Branding */}
            <View style={styles.topSection}>
              <Pressable
                onPress={step === "otp" ? () => setStep("form") : onBack}
                style={styles.backBtn}
                accessibilityLabel="Back"
                accessibilityRole="button"
              >
                <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
              </Pressable>

              <View style={styles.brandBlock}>
                <Image
                  source={require("../../../../assets/logo.png")}
                  style={styles.logoImage}
                  resizeMode="contain"
                  accessibilityLabel="VR Mall Logo"
                />
                <Text style={styles.brandTitle}>VR Mall</Text>
                <Text style={styles.brandSubtitle}>Mobile Spare Parts</Text>
                <View style={styles.brandUnderline} />
                <Text style={styles.screenTitle}>Create Customer Account</Text>
                <Text style={styles.screenSub}>
                  Register &amp; verify with mobile OTP
                </Text>
              </View>
            </View>

            {/* Error banner */}
            {error ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {step === "form" ? (
              <View style={styles.card}>
                {/* Full Name */}
                <View style={styles.fieldRow}>
                  <View style={styles.iconBadge}>
                    <Image
                      source={require("../../../../assets/icon-user.png")}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>
                      Full Name <Text style={styles.req}>*</Text>
                    </Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Enter your full name"
                      placeholderTextColor="#64748B"
                      autoCapitalize="words"
                      style={styles.input}
                      returnKeyType="next"
                      onSubmitEditing={() => mobileRef.current?.focus()}
                    />
                  </View>
                </View>

                {/* Mobile Number */}
                <View style={styles.fieldRow}>
                  <View style={styles.iconBadge}>
                    <Image
                      source={require("../../../../assets/icon-phone.png")}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>
                      Mobile Number <Text style={styles.req}>*</Text>
                    </Text>
                    <View style={styles.phoneInputBox}>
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
                        ref={mobileRef}
                        value={mobileNumber}
                        onChangeText={(v) =>
                          setMobileNumber(v.replace(/\D/g, "").slice(0, 10))
                        }
                        placeholder="Enter 10-digit mobile number"
                        placeholderTextColor="#64748B"
                        keyboardType="phone-pad"
                        maxLength={10}
                        style={styles.phoneTextInput}
                        returnKeyType="next"
                        onSubmitEditing={() => emailRef.current?.focus()}
                      />
                    </View>
                  </View>
                </View>

                {/* Email Address (Optional) */}
                <View style={styles.fieldRow}>
                  <View style={styles.iconBadge}>
                    <Image
                      source={require("../../../../assets/icon-mail.png")}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>Email Address (Optional)</Text>
                    <TextInput
                      ref={emailRef}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Enter your email address"
                      placeholderTextColor="#64748B"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                      returnKeyType="next"
                      onSubmitEditing={() => pinRef.current?.focus()}
                    />
                  </View>
                </View>

                {/* Pincode */}
                <View style={styles.fieldRow}>
                  <View style={styles.iconBadge}>
                    <Image
                      source={require("../../../../assets/icon-pin.png")}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <View style={styles.pinLabelRow}>
                      <Text style={styles.label}>
                        Pincode <Text style={styles.req}>*</Text>
                      </Text>
                      {lookingUpPin ? (
                        <ActivityIndicator size="small" color="#0B4EDB" />
                      ) : null}
                    </View>
                    <TextInput
                      ref={pinRef}
                      value={pincode}
                      onChangeText={(v) => {
                        const clean = v.replace(/\D/g, "").slice(0, 6);
                        setPincode(clean);
                        if (clean.length < 6) {
                          setCity("");
                          setStateName("");
                          setDistrict("");
                        }
                      }}
                      placeholder="e.g. 530017"
                      placeholderTextColor="#64748B"
                      keyboardType="number-pad"
                      maxLength={6}
                      style={styles.input}
                      returnKeyType="next"
                      onSubmitEditing={() => addressRef.current?.focus()}
                    />
                  </View>
                </View>

                {/* Location Details (Auto-filled from Pincode) */}
                <View style={styles.locationBox}>
                  <View style={styles.locationHeader}>
                    <Image
                      source={require("../../../../assets/icon-check-green.png")}
                      style={styles.checkIcon}
                      resizeMode="contain"
                    />
                    <Text style={styles.locationTitle}>Location Details </Text>
                    <Text style={styles.locationSub}>(Auto-filled from Pincode)</Text>
                  </View>

                  <View style={styles.locationCols}>
                    <View style={styles.locCol}>
                      <Text style={styles.locLabel}>
                        City / Town <Text style={styles.req}>*</Text>
                      </Text>
                      <View style={styles.locInputWrap}>
                        <TextInput
                          ref={cityRef}
                          value={city}
                          onChangeText={setCity}
                          placeholder="City"
                          placeholderTextColor="#94A3B8"
                          style={styles.locInput}
                          returnKeyType="next"
                          onSubmitEditing={() => stateRef.current?.focus()}
                        />
                        <Image
                          source={require("../../../../assets/icon-chevron-down.png")}
                          style={styles.locChevron}
                          resizeMode="contain"
                        />
                      </View>
                    </View>

                    <View style={styles.locCol}>
                      <Text style={styles.locLabel}>
                        State <Text style={styles.req}>*</Text>
                      </Text>
                      <View style={styles.locInputWrap}>
                        <TextInput
                          ref={stateRef}
                          value={stateName}
                          onChangeText={setStateName}
                          placeholder="State"
                          placeholderTextColor="#94A3B8"
                          style={styles.locInput}
                          returnKeyType="next"
                          onSubmitEditing={() => districtRef.current?.focus()}
                        />
                        <Image
                          source={require("../../../../assets/icon-chevron-down.png")}
                          style={styles.locChevron}
                          resizeMode="contain"
                        />
                      </View>
                    </View>

                    <View style={styles.locCol}>
                      <Text style={styles.locLabel}>
                        District <Text style={styles.req}>*</Text>
                      </Text>
                      <View style={styles.locInputWrap}>
                        <TextInput
                          ref={districtRef}
                          value={district}
                          onChangeText={setDistrict}
                          placeholder="District"
                          placeholderTextColor="#94A3B8"
                          style={styles.locInput}
                          returnKeyType="next"
                          onSubmitEditing={() => addressRef.current?.focus()}
                        />
                        <Image
                          source={require("../../../../assets/icon-chevron-down.png")}
                          style={styles.locChevron}
                          resizeMode="contain"
                        />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Complete Address */}
                <View style={[styles.fieldRow, { marginBottom: 0 }]}>
                  <View style={styles.iconBadge}>
                    <Image
                      source={require("../../../../assets/icon-home.png")}
                      style={styles.badgeIcon}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>
                      Address <Text style={styles.req}>*</Text>
                    </Text>
                    <View style={styles.addressBox}>
                      <TextInput
                        ref={addressRef}
                        value={addressLine}
                        onChangeText={(t) => setAddressLine(t.slice(0, 250))}
                        onFocus={() => {
                          setTimeout(() => {
                            scrollRef.current?.scrollToEnd({ animated: true });
                          }, 250);
                        }}
                        placeholder="Enter your complete address"
                        placeholderTextColor="#64748B"
                        autoCapitalize="sentences"
                        multiline
                        maxLength={250}
                        textAlignVertical="top"
                        style={styles.addressInput}
                      />
                      <Text style={styles.charCount}>
                        {addressLine.length}/250
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : step === "otp" ? (
              /* Step 2: OTP verification */
              <View style={styles.card}>
                <View style={styles.otpHeader}>
                  <Text style={styles.otpTitle}>4-Digit OTP Verification</Text>
                  <Text
                    style={[
                      styles.countdown,
                      countdown === 0 && styles.countdownExpired,
                    ]}
                  >
                    {countdown > 0 ? `${mm}:${ss}` : "Expired"}
                  </Text>
                </View>

                {devOtpHint ? (
                  <Text style={styles.devHint}>Dev OTP: {devOtpHint}</Text>
                ) : null}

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
            ) : (
              /* Step 3: Create Password after OTP verification */
              <View style={styles.card}>
                <View style={styles.otpHeader}>
                  <Text style={styles.otpTitle}>Create Password</Text>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#059669" }}>
                    Mobile Verified ✓
                  </Text>
                </View>

                <View style={styles.fieldRow}>
                  <View style={styles.iconBadge}>
                    <FontAwesome5 name="lock" size={14} color="#0B4EDB" />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>
                      Password <Text style={styles.req}>*</Text>
                    </Text>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        ref={passwordRef}
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Create password (min 6 chars)"
                        placeholderTextColor="#64748B"
                        secureTextEntry={!showPassword}
                        style={styles.passwordInput}
                        returnKeyType="next"
                        onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        hitSlop={8}
                        style={styles.eyeToggle}
                      >
                        <FontAwesome5
                          name={showPassword ? "eye-slash" : "eye"}
                          size={14}
                          color="#64748B"
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <View style={[styles.fieldRow, { marginBottom: 0 }]}>
                  <View style={styles.iconBadge}>
                    <FontAwesome5 name="check-circle" size={14} color="#0B4EDB" />
                  </View>
                  <View style={styles.fieldCol}>
                    <Text style={styles.label}>
                      Confirm Password <Text style={styles.req}>*</Text>
                    </Text>
                    <TextInput
                      ref={confirmPasswordRef}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Re-enter your password"
                      placeholderTextColor="#64748B"
                      secureTextEntry={!showPassword}
                      style={styles.input}
                      returnKeyType="done"
                      onSubmitEditing={handleCompleteRegistration}
                    />
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Bottom Fixed CTA (hidden while keyboard is open so inputs remain unobstructed) */}
          {!keyboardVisible ? (
            <View
              style={[
                styles.bottomBar,
                { paddingBottom: getBottomBarPadding(insets.bottom, 10) },
              ]}
            >
              {step === "form" ? (
                <Pressable
                  onPress={handleSendOtp}
                  disabled={sending}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && styles.primaryBtnPressed,
                    sending && styles.primaryBtnDisabled,
                  ]}
                  accessibilityRole="button"
                >
                  {sending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <View style={styles.btnContent}>
                      <Image
                        source={require("../../../../assets/icon-send.png")}
                        style={styles.sendIcon}
                        resizeMode="contain"
                      />
                      <Text style={styles.primaryBtnText}>Send OTP to Mobile</Text>
                    </View>
                  )}
                </Pressable>
              ) : step === "otp" ? (
                <Pressable
                  onPress={handleVerifyOtp}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && styles.primaryBtnPressed,
                    (submitting || otpDigitsCount < OTP_LENGTH) &&
                      styles.primaryBtnDisabled,
                  ]}
                  accessibilityRole="button"
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Verify OTP</Text>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleCompleteRegistration}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && styles.primaryBtnPressed,
                    submitting && styles.primaryBtnDisabled,
                  ]}
                  accessibilityRole="button"
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      Create Customer Account
                    </Text>
                  )}
                </Pressable>
              )}
            </View>
          ) : null}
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
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 14,
  },
  topSection: {
    position: "relative",
    alignItems: "center",
    marginBottom: 12,
  },
  backBtn: {
    position: "absolute",
    left: 2,
    top: 4,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    zIndex: 2,
  },
  backGlyph: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  brandBlock: {
    alignItems: "center",
  },
  logoImage: {
    width: 56,
    height: 38,
    marginBottom: 2,
  },
  brandTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 1,
  },
  brandUnderline: {
    marginTop: 6,
    width: 34,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "#1453D6",
  },
  screenTitle: {
    marginTop: 8,
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  screenSub: {
    marginTop: 2,
    fontSize: 13,
    color: "#64748B",
  },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E6EEFA",
    shadowColor: "#1D4ED8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#EEF4FF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  badgeIcon: {
    width: 18,
    height: 18,
  },
  fieldCol: {
    flex: 1,
  },
  pinLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 4,
  },
  req: {
    color: "#EF4444",
  },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0F172A",
  },
  phoneInputBox: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  countryPicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  countryCode: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
  },
  chevronIcon: {
    width: 10,
    height: 10,
  },
  inputDivider: {
    width: 1,
    height: 20,
    backgroundColor: "#CBD5E1",
    marginHorizontal: 10,
  },
  phoneTextInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    paddingVertical: 0,
  },
  locationBox: {
    backgroundColor: "#EEF8F1",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    flexWrap: "wrap",
  },
  checkIcon: {
    width: 15,
    height: 15,
    marginRight: 6,
  },
  locationTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#15803D",
  },
  locationSub: {
    fontSize: 11,
    color: "#475569",
  },
  locationCols: {
    flexDirection: "row",
    gap: 6,
  },
  locCol: {
    flex: 1,
  },
  locLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 4,
  },
  locInputWrap: {
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  locInput: {
    flex: 1,
    fontSize: 11,
    color: "#0F172A",
    paddingVertical: 0,
  },
  locChevron: {
    width: 9,
    height: 9,
    marginLeft: 2,
  },
  addressBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
    minHeight: 70,
    justifyContent: "space-between",
  },
  addressInput: {
    fontSize: 13,
    color: "#0F172A",
    minHeight: 42,
    paddingVertical: 0,
  },
  charCount: {
    alignSelf: "flex-end",
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  otpHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  otpTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  countdown: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0B4EDB",
  },
  countdownExpired: {
    color: COLORS.error,
  },
  devHint: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
    marginBottom: 10,
  },
  resendRow: {
    marginTop: 14,
    alignItems: "center",
  },
  resendText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0B4EDB",
  },
  resendTextDisabled: {
    color: "#94A3B8",
  },
  b2bLink: {
    marginTop: 12,
    alignItems: "center",
  },
  b2bLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0B4EDB",
  },
  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    backgroundColor: "transparent",
  },
  primaryBtn: {
    height: 50,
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
  primaryBtnPressed: {
    opacity: 0.92,
  },
  primaryBtnDisabled: {
    opacity: 0.55,
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  sendIcon: {
    width: 18,
    height: 18,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  typeSelectorRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 4,
  },
  typeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  typeTabActive: {
    backgroundColor: "#0B4EDB",
  },
  typeTabText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0B4EDB",
  },
  typeTabTextActive: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0F172A",
  },
  eyeToggle: {
    padding: 8,
  },
});
