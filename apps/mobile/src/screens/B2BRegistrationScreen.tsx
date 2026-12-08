import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../lib/api";
import {
  B2BApplicationSummary,
  B2BUploadedDoc,
  validateB2BRegistration,
} from "../lib/b2b";
import { getBottomBarPadding } from "../lib/safe-area";
import { saveRegisteredMobile } from "../lib/session";
import { useKeyboardVisible } from "../lib/useKeyboardVisible";
import { COLORS } from "../theme/colors";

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

export function B2BRegistrationScreen({
  accessToken,
  onBack,
  onSubmitted,
}: B2BRegistrationScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [step, setStep] = useState<1 | 2>(1);
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [businessType, setBusinessType] = useState("");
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

  const ownerRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const contactRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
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
      if (businessType.trim().length < 2) {
        setErrorMessage("Enter your business category.");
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

  const handleSubmit = async () => {
    setErrorMessage(null);
    const validation = validateB2BRegistration({
      businessName,
      ownerName,
      contactNumber,
      email,
      businessType,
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

    setSubmitting(true);
    try {
      let referenceCode = `B2B-${Math.floor(1000 + Math.random() * 9000)}`;
      const apiBase = getApiBaseUrl();
      if (apiBase) {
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
            email: email.trim(),
            businessType: businessType.trim(),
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
        } | null;
        if (created?.id) {
          referenceCode = created.id.slice(-8).toUpperCase();
        }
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
      {/* Contextual Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={handleBackPress}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>B2B Registration</Text>
            <Text style={styles.headerSub}>Unlock wholesale pricing</Text>
          </View>
        </View>
        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>Step {step} of 2</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Step 1: Business Information */}
          {step === 1 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Business Information</Text>

              <Text style={styles.label}>Registered Business / Shop Name</Text>
              <TextInput
                value={businessName}
                onChangeText={setBusinessName}
                returnKeyType="next"
                onSubmitEditing={() => ownerRef.current?.focus()}
                style={styles.input}
              />

              <Text style={styles.label}>Owner Name</Text>
              <TextInput
                ref={ownerRef}
                value={ownerName}
                onChangeText={setOwnerName}
                returnKeyType="next"
                onSubmitEditing={() => contactRef.current?.focus()}
                style={styles.input}
              />

              <Text style={styles.label}>Contact Number (10-digit)</Text>
              <TextInput
                ref={contactRef}
                value={contactNumber}
                onChangeText={(t) =>
                  setContactNumber(t.replace(/\D/g, "").slice(0, 10))
                }
                keyboardType="phone-pad"
                maxLength={10}
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                style={styles.input}
              />

              <Text style={styles.label}>Business Email</Text>
              <TextInput
                ref={emailRef}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => categoryRef.current?.focus()}
                style={styles.input}
              />

              <Text style={styles.label}>Business Category</Text>
              <TextInput
                ref={categoryRef}
                value={businessType}
                onChangeText={setBusinessType}
                returnKeyType="next"
                onSubmitEditing={() => pinRef.current?.focus()}
                style={styles.input}
              />

              <View style={styles.row2}>
                <View style={styles.half}>
                  <Text style={styles.label}>PIN Code</Text>
                  <View style={styles.pinWrap}>
                    <TextInput
                      ref={pinRef}
                      value={postalCode}
                      onChangeText={(t) =>
                        setPostalCode(t.replace(/\D/g, "").slice(0, 6))
                      }
                      keyboardType="number-pad"
                      maxLength={6}
                      returnKeyType="next"
                      onSubmitEditing={() => addressRef.current?.focus()}
                      style={[styles.input, { flex: 1 }]}
                    />
                    {pinLoading ? (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.primary}
                        style={styles.pinSpinner}
                      />
                    ) : null}
                  </View>
                </View>
                <View style={styles.half}>
                  <Text style={styles.label}>City</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    style={styles.input}
                  />
                </View>
              </View>

              {pinStatus ? (
                <Text style={styles.pinStatusText}>{pinStatus}</Text>
              ) : null}

              <Text style={styles.label}>State</Text>
              <TextInput
                value={stateName}
                onChangeText={setStateName}
                style={styles.input}
              />

              <Text style={styles.label}>Remaining Business Address</Text>
              <TextInput
                ref={addressRef}
                value={streetAddress}
                onChangeText={setStreetAddress}
                multiline
                returnKeyType="next"
                onSubmitEditing={() => mapRef.current?.focus()}
                style={[styles.input, styles.textArea]}
              />

              <View style={styles.labelWithAction}>
                <Text style={styles.label}>Google Maps Location Link</Text>
                <Pressable
                  onPress={() => void Linking.openURL("https://maps.google.com")}
                  hitSlop={8}
                >
                  <Text style={styles.mapLinkAction}>Open Google Maps</Text>
                </Pressable>
              </View>
              <TextInput
                ref={mapRef}
                value={googleMapLink}
                onChangeText={setGoogleMapLink}
                autoCapitalize="none"
                keyboardType="url"
                returnKeyType="done"
                style={styles.input}
              />
            </View>
          )}

          {/* Step 2: GST, PAN & Business Documents */}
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

              {/* Shop Images */}
              <View style={styles.shopPhotosSection}>
                <Text style={styles.label}>Shop Images</Text>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 11, color: COLORS.onSurfaceVariant },
  stepPill: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 24 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { fontSize: 12, fontWeight: "600", color: COLORS.onErrorContainer },
  card: {
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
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
