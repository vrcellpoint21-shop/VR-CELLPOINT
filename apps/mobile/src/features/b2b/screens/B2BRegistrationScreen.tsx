import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import {
  B2BApplicationSummary,
  B2BUploadedDoc,
  validateB2BRegistration,
} from "../services/b2b";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { saveMobileSession, saveRegisteredMobile } from "../../../shared/api/session";
import { MobileUser } from "../../auth/services/auth";
import {
  useKeyboardHeight,
  useKeyboardVisible,
} from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

interface B2BRegistrationScreenProps {
  accessToken?: string;
  onBack: () => void;
  onSubmitted: (summary: B2BApplicationSummary) => void;
}

function estimateBase64Kb(base64?: string | null): string {
  if (!base64) return "Compressed";
  const kb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
  return `${kb} KB`;
}

const BUSINESS_CATEGORIES = [
  "Mobile Repair Shop",
  "Spare Parts Retailer",
  "Wholesale Distributor",
  "Authorized Service Center",
  "Mobile Accessories Store",
  "Other",
];

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export function B2BRegistrationScreen({
  accessToken,
  onBack,
  onSubmitted,
}: B2BRegistrationScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const keyboardHeight = useKeyboardHeight();
  const [step, setStep] = useState<1 | 2>(1);
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [customBusinessType, setCustomBusinessType] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpVerifiedToken, setOtpVerifiedToken] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [googleMapLink, setGoogleMapLink] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [documents, setDocuments] = useState<B2BUploadedDoc[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pickerModal, setPickerModal] = useState<"category" | "state" | null>(null);

  const ownerRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const contactRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const categoryRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pinRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const addressRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const mapRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const gstRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const panRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const pin = postalCode.trim();
    if (!/^\d{6}$/.test(pin)) {
      setPinStatus(null);
      setPinLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    setPinLoading(true);
    setPinStatus(null);

    void fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as Array<{
          Status?: string;
          PostOffice?: Array<{
            District?: string;
            Block?: string;
            State?: string;
          }>;
        }>;
        const first = json?.[0];
        if (
          first?.Status === "Success" &&
          Array.isArray(first.PostOffice) &&
          first.PostOffice.length > 0
        ) {
          const po = first.PostOffice[0];
          const detectedCity = (po.District || po.Block || "").trim();
          const detectedState = (po.State || "").trim();
          if (detectedCity) setCity(detectedCity);
          if (detectedState) setStateName(detectedState);
          if (detectedCity && detectedState) {
            setPinStatus(`Detected: ${detectedCity}, ${detectedState}`);
          }
        } else {
          setPinStatus("PIN code not found. Enter City & State manually.");
        }
      })
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted) setPinLoading(false);
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [postalCode]);

  const combinedBusinessAddress = [
    streetAddress.trim(),
    city.trim(),
    stateName.trim(),
    postalCode.trim(),
  ]
    .filter(Boolean)
    .join(", ");

  const handleAttachDoc = (
    documentType: B2BUploadedDoc["documentType"],
    fileName: string,
    fileSizeLabel: string,
    fileUrl?: string
  ) => {
    setDocuments((prev) => {
      if (documentType === "SHOP_IMAGE") {
        return [
          ...prev,
          { documentType, fileName, fileSizeLabel, fileUrl },
        ];
      }
      const filtered = prev.filter((d) => d.documentType !== documentType);
      return [
        ...filtered,
        { documentType, fileName, fileSizeLabel, fileUrl },
      ];
    });
    setErrorMessage(null);
  };

  const handlePickDocumentOrImage = async (
    documentType: B2BUploadedDoc["documentType"],
    source: "camera" | "library"
  ) => {
    setErrorMessage(null);
    try {
      // Check optional native module first so missing native binary never throws unhandled Error
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { requireOptionalNativeModule } = require("expo-modules-core") as {
        requireOptionalNativeModule?: (name: string) => unknown;
      };
      if (
        typeof requireOptionalNativeModule === "function" &&
        !requireOptionalNativeModule("ExponentImagePicker")
      ) {
        setErrorMessage(
          "Camera/Gallery picker is not in this app build yet. Run 'npx expo run:android' or restart Expo Go to enable it."
        );
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ImagePicker = require("expo-image-picker") as typeof import("expo-image-picker");
      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setErrorMessage("Camera permission is required to take a photo.");
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.72,
          base64: true,
        });
        if (res.canceled || !res.assets?.[0]) return;
        const asset = res.assets[0];
        const dataUrl = asset.base64
          ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`
          : asset.uri;
        handleAttachDoc(
          documentType,
          asset.fileName ?? `${documentType}_${Date.now()}.jpg`,
          estimateBase64Kb(asset.base64),
          dataUrl
        );
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setErrorMessage("Storage permission is required to select a file.");
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.72,
          base64: true,
        });
        if (res.canceled || !res.assets?.[0]) return;
        const asset = res.assets[0];
        const dataUrl = asset.base64
          ? `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`
          : asset.uri;
        handleAttachDoc(
          documentType,
          asset.fileName ?? `${documentType}_${Date.now()}.jpg`,
          estimateBase64Kb(asset.base64),
          dataUrl
        );
      }
    } catch {
      setErrorMessage(
        "Image picker native module is not available in this build. Rebuild or restart Expo Go with expo-image-picker."
      );
    }
  };

  const handleRemoveShopImage = (index: number) => {
    let seen = -1;
    setDocuments((prev) =>
      prev.filter((d) => {
        if (d.documentType !== "SHOP_IMAGE") return true;
        seen += 1;
        return seen !== index;
      })
    );
  };

  const handleNextStep = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (businessName.trim().length < 2) {
        setErrorMessage("Enter your registered business / shop name.");
        return;
      }
      if (ownerName.trim().length < 2) {
        setErrorMessage("Enter owner / proprietor full name.");
        return;
      }
      if (!/^\d{10}$/.test(contactNumber.trim())) {
        setErrorMessage("Enter a valid 10-digit contact number.");
        return;
      }
      if (!accessToken) {
        if (password.length < 6) {
          setErrorMessage("Password must be at least 6 characters.");
          return;
        }
        if (password !== confirmPassword) {
          setErrorMessage("Passwords do not match.");
          return;
        }
      }
      const resolvedCategory =
        businessType === "Other"
          ? customBusinessType.trim()
          : businessType.trim();
      if (resolvedCategory.length < 2) {
        setErrorMessage(
          businessType === "Other"
            ? "Enter your business category."
            : "Select your business category."
        );
        return;
      }
      if (!/^\d{6}$/.test(postalCode.trim())) {
        setErrorMessage("Enter a valid 6-digit PIN code.");
        return;
      }
      if (!city.trim() || !stateName.trim()) {
        setErrorMessage("Enter city and state.");
        return;
      }
      if (streetAddress.trim().length < 4) {
        setErrorMessage("Enter remaining shop / street address.");
        return;
      }
      setStep(2);
    }
  };

  const handleBackPress = () => {
    setErrorMessage(null);
    if (step > 1) {
      setStep(1);
    } else {
      onBack();
    }
  };

  const handleSendOtp = async () => {
    setErrorMessage(null);
    if (!/^\d{10}$/.test(contactNumber.trim())) {
      setErrorMessage("Enter a valid 10-digit contact number.");
      return;
    }
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setErrorMessage("API server URL is not configured.");
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobileNumber: contactNumber.trim(),
          purpose: "register",
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        otpToken?: string;
        devOtp?: string;
        error?: string;
      } | null;
      if (!res.ok || !json?.otpToken) {
        setErrorMessage(json?.error ?? "Unable to send OTP.");
        return;
      }
      setOtpToken(json.otpToken);
      setDevOtpHint(json.devOtp ?? null);
    } catch {
      setErrorMessage("Network error sending OTP.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    const digits = otpCode.replace(/\D/g, "");
    if (digits.length < 4) {
      setErrorMessage("Enter the 4-digit OTP.");
      return;
    }
    const apiBase = getApiBaseUrl();
    if (!apiBase || !otpToken) {
      setErrorMessage("Please request an OTP first.");
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobileNumber: contactNumber.trim(),
          otp: digits,
          otpToken,
          purpose: "register",
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        verified?: boolean;
        otpVerifiedToken?: string;
        error?: string;
        message?: string;
      } | null;
      if (!res.ok || !json?.otpVerifiedToken) {
        setErrorMessage(json?.error ?? json?.message ?? "Invalid or expired OTP.");
        return;
      }
      setOtpVerifiedToken(json.otpVerifiedToken);
    } catch {
      setErrorMessage("Network error verifying OTP.");
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!accessToken && !otpVerifiedToken) {
      setErrorMessage("Please verify your mobile number with OTP before submitting.");
      return;
    }
    const resolvedCategory =
      businessType === "Other"
        ? customBusinessType.trim()
        : businessType.trim();
    const validation = validateB2BRegistration({
      businessName,
      ownerName,
      contactNumber,
      businessType: resolvedCategory,
      gstNumber,
      panNumber,
      businessAddress: combinedBusinessAddress,
      googleMapLink,
      documents,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error ?? "Please check your business details.");
      return;
    }

    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setErrorMessage("API server URL is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      let referenceCode = `B2B-${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await fetch(`${apiBase}/api/b2b/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          businessName: businessName.trim(),
          ownerName: ownerName.trim(),
          contactNumber: contactNumber.trim(),
          ...(!accessToken
            ? {
              password,
              otpVerifiedToken,
            }
            : {}),
          businessType: resolvedCategory,
          gstNumber: gstNumber.trim().toUpperCase() || null,
          panNumber: panNumber.trim().toUpperCase() || null,
          businessAddress: combinedBusinessAddress,
          googleMapLink: googleMapLink.trim() || null,
          documents,
        }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setErrorMessage(payload?.error ?? "Unable to submit B2B application.");
        return;
      }
      const created = (await res.json().catch(() => null)) as {
        id?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: MobileUser;
      } | null;
      if (created?.id) {
        referenceCode = created.id.slice(-8).toUpperCase();
      }
      if (created?.accessToken && created?.refreshToken && created?.user) {
        await saveMobileSession({
          accessToken: created.accessToken,
          refreshToken: created.refreshToken,
          user: created.user,
        });
      }

      await saveRegisteredMobile(contactNumber.trim());
      onSubmitted({
        referenceCode,
        businessName: businessName.trim(),
        status: "PENDING",
      });
    } catch {
      setErrorMessage("Network error submitting B2B application.");
    } finally {
      setSubmitting(false);
    }
  };

  const gstDoc = documents.find((d) => d.documentType === "GST_CERTIFICATE");
  const licenseDoc = documents.find((d) => d.documentType === "SHOP_LICENSE");
  const shopImages = documents.filter((d) => d.documentType === "SHOP_IMAGE");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Hero Header */}
      <View style={styles.heroHeader}>
        <View style={styles.heroTopRow}>
          <Pressable
            onPress={handleBackPress}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>Step {step} of 2</Text>
          </View>
        </View>
        <View style={styles.heroMainRow}>
          <View style={styles.heroTitleCol}>
            <Text style={styles.headerTitle}>B2B Registration</Text>
            <Text style={styles.headerSub}>
              Unlock exclusive wholesale pricing for your business
            </Text>
          </View>
          <View style={styles.heroShopBadge}>
            <FontAwesome5 name="store" size={24} color={COLORS.primary} />
          </View>
        </View>
      </View>

      {/* 2-Step Stepper Bar */}
      <View style={styles.stepperBar}>
        <Pressable
          onPress={() => setStep(1)}
          style={styles.stepperItem}
        >
          <View
            style={[
              styles.stepCircle,
              step === 1 ? styles.stepCircleActive : styles.stepCircleDone,
            ]}
          >
            {step > 1 ? (
              <FontAwesome5 name="check" size={10} color="#FFFFFF" />
            ) : (
              <Text style={styles.stepCircleNumActive}>1</Text>
            )}
          </View>
          <Text
            style={[
              styles.stepBarLabel,
              step === 1 && styles.stepBarLabelActive,
            ]}
          >
            Business Information
          </Text>
        </Pressable>

        <View style={styles.stepConnector} />

        <Pressable
          onPress={() => {
            if (step === 2) return;
            handleNextStep();
          }}
          style={styles.stepperItem}
        >
          <View
            style={[
              styles.stepCircle,
              step === 2 ? styles.stepCircleActive : styles.stepCircleIdle,
            ]}
          >
            <Text
              style={
                step === 2 ? styles.stepCircleNumActive : styles.stepCircleNumIdle
              }
            >
              2
            </Text>
          </View>
          <Text
            style={[
              styles.stepBarLabel,
              step === 2 && styles.stepBarLabelActive,
            ]}
          >
            Tax &amp; Documents
            OTP Verification
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            keyboardHeight > 0 && { paddingBottom: keyboardHeight + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Step 1: Business Information */}
          {step === 1 && (
            <View style={styles.formCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardIconBox}>
                  <FontAwesome5 name="store" size={16} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.cardTitle}>Business Information</Text>
                  <Text style={styles.cardSubtitle}>Tell us about your business</Text>
                </View>
              </View>

              <Text style={styles.label}>
                Registered Business / Shop Name<Text style={styles.reqStar}> *</Text>
              </Text>
              <View style={styles.inputBox}>
                <FontAwesome5 name="store" size={14} color={COLORS.onSurfaceVariant} />
                <TextInput
                  value={businessName}
                  onChangeText={setBusinessName}
                  placeholder="Enter your business or shop name"
                  placeholderTextColor={COLORS.outline}
                  returnKeyType="next"
                  onSubmitEditing={() => ownerRef.current?.focus()}
                  style={styles.inputInner}
                />
              </View>

              <Text style={styles.label}>
                Owner Name<Text style={styles.reqStar}> *</Text>
              </Text>
              <View style={styles.inputBox}>
                <FontAwesome5 name="user" size={14} color={COLORS.onSurfaceVariant} />
                <TextInput
                  ref={ownerRef}
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Enter owner's full name"
                  placeholderTextColor={COLORS.outline}
                  returnKeyType="next"
                  onSubmitEditing={() => contactRef.current?.focus()}
                  style={styles.inputInner}
                />
              </View>

              <Text style={styles.label}>
                Contact Number (10-digit)<Text style={styles.reqStar}> *</Text>
              </Text>
              <View style={styles.inputBox}>
                <FontAwesome5 name="phone" size={14} color={COLORS.onSurfaceVariant} />
                <TextInput
                  ref={contactRef}
                  value={contactNumber}
                  onChangeText={(t) =>
                    setContactNumber(t.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={COLORS.outline}
                  keyboardType="phone-pad"
                  maxLength={10}
                  returnKeyType="next"
                  onSubmitEditing={() => pinRef.current?.focus()}
                  style={styles.inputInner}
                />
              </View>

              {!accessToken ? (
                <>
                  <Text style={styles.label}>
                    Account Password<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <View style={styles.inputBox}>
                    <FontAwesome5 name="lock" size={14} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Create password (min 6 chars)"
                      placeholderTextColor={COLORS.outline}
                      secureTextEntry={!showPassword}
                      style={styles.inputInner}
                    />
                    <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                      <FontAwesome5
                        name={showPassword ? "eye-slash" : "eye"}
                        size={14}
                        color={COLORS.onSurfaceVariant}
                      />
                    </Pressable>
                  </View>

                  <Text style={styles.label}>
                    Confirm Password<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <View style={styles.inputBox}>
                    <FontAwesome5 name="check-circle" size={14} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Re-enter password"
                      placeholderTextColor={COLORS.outline}
                      secureTextEntry={!showPassword}
                      style={styles.inputInner}
                    />
                  </View>
                </>
              ) : null}

              <Text style={styles.label}>
                Business Category<Text style={styles.reqStar}> *</Text>
              </Text>
              <Pressable
                onPress={() => setPickerModal("category")}
                style={styles.inputBox}
              >
                <FontAwesome5 name="th-large" size={14} color={COLORS.onSurfaceVariant} />
                <Text
                  style={[
                    styles.pickerValueText,
                    !businessType && styles.pickerPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {businessType || "Select business category"}
                </Text>
                <FontAwesome5 name="chevron-down" size={12} color={COLORS.onSurfaceVariant} />
              </Pressable>

              {businessType === "Other" ? (
                <>
                  <Text style={styles.label}>
                    Specify Business Category<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <View style={styles.inputBox}>
                    <FontAwesome5 name="edit" size={14} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      ref={categoryRef}
                      value={customBusinessType}
                      onChangeText={setCustomBusinessType}
                      placeholder="Enter your business category"
                      placeholderTextColor={COLORS.outline}
                      autoCapitalize="words"
                      returnKeyType="next"
                      onSubmitEditing={() => pinRef.current?.focus()}
                      style={styles.inputInner}
                    />
                  </View>
                </>
              ) : null}

              <View style={styles.row2}>
                <View style={styles.half}>
                  <Text style={styles.label}>
                    PIN Code<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <View style={styles.inputBox}>
                    <FontAwesome5 name="map-marker-alt" size={14} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      ref={pinRef}
                      value={postalCode}
                      onChangeText={(t) =>
                        setPostalCode(t.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="Enter 6-digit PIN"
                      placeholderTextColor={COLORS.outline}
                      keyboardType="number-pad"
                      maxLength={6}
                      returnKeyType="next"
                      onSubmitEditing={() => addressRef.current?.focus()}
                      style={styles.inputInner}
                    />
                    {pinLoading ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : null}
                  </View>
                </View>
                <View style={styles.half}>
                  <Text style={styles.label}>
                    City<Text style={styles.reqStar}> *</Text>
                  </Text>
                  <View style={styles.inputBox}>
                    <FontAwesome5 name="building" size={14} color={COLORS.onSurfaceVariant} />
                    <TextInput
                      value={city}
                      onChangeText={setCity}
                      placeholder="Enter city"
                      placeholderTextColor={COLORS.outline}
                      style={styles.inputInner}
                    />
                  </View>
                </View>
              </View>

              {pinStatus ? (
                <Text style={styles.pinStatusText}>{pinStatus}</Text>
              ) : null}

              <Text style={styles.label}>
                State<Text style={styles.reqStar}> *</Text>
              </Text>
              <Pressable
                onPress={() => setPickerModal("state")}
                style={styles.inputBox}
              >
                <FontAwesome5 name="compass" size={14} color={COLORS.onSurfaceVariant} />
                <Text
                  style={[
                    styles.pickerValueText,
                    !stateName && styles.pickerPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {stateName || "Select state"}
                </Text>
                <FontAwesome5 name="chevron-down" size={12} color={COLORS.onSurfaceVariant} />
              </Pressable>

              <Text style={styles.label}>
                Remaining Business Address<Text style={styles.reqStar}> *</Text>
              </Text>
              <View style={[styles.inputBox, styles.inputBoxMultiline]}>
                <FontAwesome5
                  name="map-marker-alt"
                  size={14}
                  color={COLORS.onSurfaceVariant}
                  style={{ marginTop: 3 }}
                />
                <TextInput
                  ref={addressRef}
                  value={streetAddress}
                  onChangeText={(t) => setStreetAddress(t.slice(0, 250))}
                  placeholder="Enter complete business address"
                  placeholderTextColor={COLORS.outline}
                  multiline
                  maxLength={250}
                  returnKeyType="next"
                  onSubmitEditing={() => mapRef.current?.focus()}
                  style={[styles.inputInner, styles.textArea]}
                />
              </View>
              <Text style={styles.charCounter}>{`${streetAddress.length} / 250`}</Text>

              <View style={styles.labelWithAction}>
                <Text style={styles.label}>Google Maps Location Link</Text>
                <Pressable
                  onPress={() => void Linking.openURL("https://maps.google.com")}
                  hitSlop={8}
                >
                  <Text style={styles.mapLinkAction}>Open Google Maps</Text>
                </Pressable>
              </View>
              <View style={styles.inputBox}>
                <FontAwesome5 name="map-pin" size={14} color={COLORS.onSurfaceVariant} />
                <TextInput
                  ref={mapRef}
                  value={googleMapLink}
                  onChangeText={setGoogleMapLink}
                  placeholder="Paste Google Maps link (optional)"
                  placeholderTextColor={COLORS.outline}
                  autoCapitalize="none"
                  keyboardType="url"
                  returnKeyType="done"
                  style={styles.inputInner}
                />
              </View>

              {/* Shop Images */}
              <View style={styles.shopPhotosSection}>
                <Text style={styles.label}>Shop Photo</Text>
                <View style={styles.photoPickerRow}>
                  <Pressable
                    onPress={() =>
                      void handlePickDocumentOrImage("SHOP_IMAGE", "camera")
                    }
                    style={styles.photoPickerBtn}
                  >
                    <FontAwesome5 name="camera" size={14} color={COLORS.primary} />
                    <Text style={styles.photoPickerBtnText}>Camera</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      void handlePickDocumentOrImage("SHOP_IMAGE", "library")
                    }
                    style={styles.photoPickerBtn}
                  >
                    <FontAwesome5
                      name="folder-open"
                      size={14}
                      color={COLORS.primary}
                    />
                    <Text style={styles.photoPickerBtnText}>Local Files</Text>
                  </Pressable>
                </View>

                {shopImages.length > 0 && (
                  <View style={styles.shopImageGrid}>
                    {shopImages.map((img, idx) => (
                      <View
                        key={`${img.fileName}-${idx}`}
                        style={styles.shopThumbWrap}
                      >
                        {img.fileUrl ? (
                          <Image
                            source={{ uri: img.fileUrl }}
                            style={styles.shopThumbImage}
                            resizeMode="cover"
                          />
                        ) : null}
                        <Pressable
                          onPress={() => handleRemoveShopImage(idx)}
                          style={styles.removePhotoBtn}
                          accessibilityLabel="Remove shop photo"
                        >
                          <FontAwesome5 name="times" size={10} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Step 2: GST, PAN & Business Documents */}
          {/* Step 2: Mobile OTP Verification */}
          {step === 2 && (
            <>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>GST &amp; PAN Details</Text>
                <Text style={styles.label}>GSTIN (15-digit, where applicable)</Text>
                <TextInput
                  ref={gstRef}
                  value={gstNumber}
                  onChangeText={(t) => setGstNumber(t.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={15}
                  returnKeyType="next"
                  onSubmitEditing={() => panRef.current?.focus()}
                  style={[styles.input, styles.monoInput]}
                />

                <Text style={styles.label}>Business PAN Number</Text>
                <TextInput
                  ref={panRef}
                  value={panNumber}
                  onChangeText={(t) => setPanNumber(t.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={10}
                  returnKeyType="done"
                  style={[styles.input, styles.monoInput]}
                />
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  Business Documents &amp; Shop Images
                </Text>

                {/* GST Certificate */}
                <View style={[styles.docBlock, gstDoc && styles.docBlockDone]}>
                  <View style={styles.uploadLeft}>
                    <View
                      style={[
                        styles.uploadIconCircle,
                        gstDoc && styles.uploadIconCircleDone,
                      ]}
                    >
                      <FontAwesome5
                        name={gstDoc ? "check" : "file-alt"}
                        size={14}
                        color={gstDoc ? "#FFFFFF" : COLORS.primary}
                      />
                    </View>
                    <View style={styles.uploadMeta}>
                      <Text style={styles.uploadTitle}>
                        {gstDoc ? gstDoc.fileName : "GST Certificate"}
                      </Text>
                      <Text style={styles.uploadSub}>
                        {gstDoc ? gstDoc.fileSizeLabel : "Camera or local image"}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.photoPickerRow}>
                    <Pressable
                      onPress={() =>
                        void handlePickDocumentOrImage("GST_CERTIFICATE", "camera")
                      }
                      style={styles.photoPickerBtn}
                    >
                      <FontAwesome5 name="camera" size={13} color={COLORS.primary} />
                      <Text style={styles.photoPickerBtnText}>Camera</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        void handlePickDocumentOrImage("GST_CERTIFICATE", "library")
                      }
                      style={styles.photoPickerBtn}
                    >
                      <FontAwesome5
                        name="folder-open"
                        size={13}
                        color={COLORS.primary}
                      />
                      <Text style={styles.photoPickerBtnText}>Local Files</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Shop Act / Trade License */}
                <View style={[styles.docBlock, licenseDoc && styles.docBlockDone]}>
                  <View style={styles.uploadLeft}>
                    <View
                      style={[
                        styles.uploadIconCircle,
                        licenseDoc && styles.uploadIconCircleDone,
                      ]}
                    >
                      <FontAwesome5
                        name={licenseDoc ? "check" : "file-alt"}
                        size={14}
                        color={licenseDoc ? "#FFFFFF" : COLORS.primary}
                      />
                    </View>
                    <View style={styles.uploadMeta}>
                      <Text style={styles.uploadTitle}>
                        {licenseDoc
                          ? licenseDoc.fileName
                          : "Shop Act / Trade License"}
                      </Text>
                      <Text style={styles.uploadSub}>
                        {licenseDoc
                          ? licenseDoc.fileSizeLabel
                          : "Camera or local image"}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.photoPickerRow}>
                    <Pressable
                      onPress={() =>
                        void handlePickDocumentOrImage("SHOP_LICENSE", "camera")
                      }
                      style={styles.photoPickerBtn}
                    >
                      <FontAwesome5 name="camera" size={13} color={COLORS.primary} />
                      <Text style={styles.photoPickerBtnText}>Camera</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        void handlePickDocumentOrImage("SHOP_LICENSE", "library")
                      }
                      style={styles.photoPickerBtn}
                    >
                      <FontAwesome5
                        name="folder-open"
                        size={13}
                        color={COLORS.primary}
                      />
                      <Text style={styles.photoPickerBtnText}>Local Files</Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              {!accessToken ? (
                <View style={styles.formCard}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardIconBox}>
                      <FontAwesome5 name="mobile-alt" size={16} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>Mobile OTP Verification</Text>
                      <Text style={styles.cardSubtitle}>
                        Verify +91 {contactNumber} before submitting
                      </Text>
                    </View>
                  </View>

                  {otpVerifiedToken ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
                      <FontAwesome5 name="check-circle" size={16} color="#059669" />
                      <Text style={{ fontSize: 13, fontWeight: "700", color: "#059669" }}>
                        Mobile number verified successfully
                      </Text>
                    </View>
                  ) : (
                    <>
                      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                        <View style={[styles.inputBox, { flex: 1, marginBottom: 0 }]}>
                          <TextInput
                            value={otpCode}
                            onChangeText={(t) => setOtpCode(t.replace(/\D/g, "").slice(0, 4))}
                            placeholder="4-digit OTP"
                            placeholderTextColor={COLORS.outline}
                            keyboardType="number-pad"
                            maxLength={4}
                            style={styles.inputInner}
                          />
                        </View>
                        <Pressable
                          onPress={() => void handleSendOtp()}
                          disabled={otpSending}
                          style={[styles.photoPickerBtn, { flex: 0, paddingHorizontal: 14 }]}
                        >
                          <Text style={styles.photoPickerBtnText}>
                            {otpSending ? "Sending..." : otpToken ? "Resend" : "Send OTP"}
                          </Text>
                        </Pressable>
                        {otpToken ? (
                          <Pressable
                            onPress={() => void handleVerifyOtp()}
                            disabled={otpVerifying}
                            style={[
                              styles.photoPickerBtn,
                              { flex: 0, paddingHorizontal: 14, backgroundColor: COLORS.primary, borderColor: COLORS.primary },
                            ]}
                          >
                            <Text style={[styles.photoPickerBtnText, { color: "#FFFFFF" }]}>
                              {otpVerifying ? "..." : "Verify"}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                      {devOtpHint ? (
                        <Text style={{ marginTop: 6, fontSize: 12, fontWeight: "700", color: COLORS.primary }}>
                          Dev OTP: {devOtpHint}
                        </Text>
                      ) : null}
                    </>
                  )}
                </View>
              ) : null}
            </>
          )}
        </ScrollView>

        {/* Sticky Next / Submit Bar */}
        {!keyboardVisible ? (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
            ]}
          >
            {step === 1 ? (
              <Pressable onPress={handleNextStep} style={styles.submitBtn}>
                <Text style={styles.submitBtnText}>
                  Next: Tax &amp; Documents →
                </Text>
                <Pressable
                  onPress={accessToken ? handleSubmit : handleNextStep}
                  disabled={submitting}
                  style={styles.submitBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.onPrimary} />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      {accessToken
                        ? "Submit B2B Application →"
                        : "Next: OTP Verification →"}
                    </Text>
                  )}
                </Pressable>
                ) : (
                <Pressable
                  onPress={handleSubmit}
                  disabled={submitting}
                  style={styles.submitBtn}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.onPrimary} />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      Submit B2B Application →
                    </Text>
                  )}
                </Pressable>
            )}
              </View>
            ) : null}
          </KeyboardAvoidingView>

      {/* Category / State Dropdown Modal */}
        <Modal
          visible={pickerModal !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPickerModal(null)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPickerModal(null)}
          >
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {pickerModal === "category" ? "Select Business Category" : "Select State"}
                </Text>
                <Pressable onPress={() => setPickerModal(null)} hitSlop={8}>
                  <FontAwesome5 name="times" size={16} color={COLORS.onSurfaceVariant} />
                </Pressable>
              </View>
              <ScrollView style={styles.modalList}>
                {(pickerModal === "category" ? BUSINESS_CATEGORIES : INDIAN_STATES).map(
                  (opt) => {
                    const selected =
                      pickerModal === "category"
                        ? businessType === opt
                        : stateName === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => {
                          if (pickerModal === "category") setBusinessType(opt);
                          else setStateName(opt);
                          setPickerModal(null);
                        }}
                        style={[
                          styles.modalOption,
                          selected && styles.modalOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            selected && styles.modalOptionTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                        {selected ? (
                          <FontAwesome5 name="check" size={13} color={COLORS.primary} />
                        ) : null}
                      </Pressable>
                    );
                  }
                )}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  flex: { flex: 1 },
  heroHeader: {
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    gap: 10,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroMainRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroTitleCol: { flex: 1, gap: 3 },
  heroShopBadge: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.secondaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 22, fontWeight: "800", color: COLORS.onSurface },
  headerSub: { fontSize: 12.5, color: COLORS.onSurfaceVariant, lineHeight: 17 },
  stepPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  stepperBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 10,
  },
  stepperItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleActive: { backgroundColor: COLORS.primary },
  stepCircleDone: { backgroundColor: COLORS.success },
  stepCircleIdle: { backgroundColor: "#CBD5E1" },
  stepCircleNumActive: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  stepCircleNumIdle: { color: "#475569", fontSize: 12, fontWeight: "800" },
  stepBarLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  stepBarLabelActive: {
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  stepConnector: {
    width: 28,
    height: 1.5,
    backgroundColor: "#CBD5E1",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 14, paddingBottom: 24 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { fontSize: 12, fontWeight: "600", color: COLORS.onErrorContainer },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginTop: 6,
  },
  reqStar: {
    color: COLORS.error,
    fontWeight: "800",
  },
  inputBox: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  inputBoxMultiline: {
    alignItems: "flex-start",
    paddingVertical: 10,
  },
  inputInner: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.onSurface,
    paddingVertical: 6,
  },
  pickerValueText: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.onSurface,
  },
  pickerPlaceholder: {
    color: COLORS.outline,
  },
  charCounter: {
    alignSelf: "flex-end",
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: -2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "65%",
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  modalList: {
    paddingHorizontal: 12,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 4,
  },
  modalOptionActive: {
    backgroundColor: COLORS.surfaceContainer,
  },
  modalOptionText: {
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  modalOptionTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  pinWrap: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  pinSpinner: {
    position: "absolute",
    right: 10,
  },
  pinStatusText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.primary,
  },
  labelWithAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  mapLinkAction: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  input: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  monoInput: { fontVariant: ["tabular-nums"] },
  textArea: { minHeight: 72, textAlignVertical: "top" },
  docBlock: {
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderStyle: "dashed",
    padding: 12,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  docBlockDone: {
    borderStyle: "solid",
    borderColor: COLORS.success,
    backgroundColor: COLORS.successContainer,
  },
  uploadLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  uploadIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadIconCircleDone: { backgroundColor: COLORS.success },
  uploadMeta: { flex: 1, gap: 2 },
  uploadTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  uploadSub: { fontSize: 11, color: COLORS.onSurfaceVariant },
  shopPhotosSection: {
    marginTop: 6,
    gap: 8,
  },
  photoPickerRow: {
    flexDirection: "row",
    gap: 10,
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  photoPickerBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  shopImageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 4,
  },
  shopThumbWrap: {
    width: 76,
    height: 76,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  shopThumbImage: {
    width: "100%",
    height: "100%",
  },
  removePhotoBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.onPrimary },
});
