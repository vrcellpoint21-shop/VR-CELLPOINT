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
import { getBottomBarPadding } from "../lib/safe-area";
import {
  B2BApplicationSummary,
  B2BBusinessCategory,
  B2BUploadedDoc,
  validateB2BRegistration,
} from "../lib/b2b";
import { getApiBaseUrl } from "../lib/api";
import { saveRegisteredMobile } from "../lib/session";
import { COLORS } from "../theme/colors";

interface B2BRegistrationScreenProps {
  accessToken?: string;
  onBack: () => void;
  onSubmitted: (summary: B2BApplicationSummary) => void;
}

const BUSINESS_CATEGORIES: B2BBusinessCategory[] = [
  "Mobile Repair Centre",
  "Spare Parts Retailer",
  "Multi-Brand Service Hub",
];

export function B2BRegistrationScreen({
  accessToken,
  onBack,
  onSubmitted,
}: B2BRegistrationScreenProps) {
  const insets = useSafeAreaInsets();
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [businessType, setBusinessType] = useState<B2BBusinessCategory>(
    "Mobile Repair Centre"
  );
  const [gstNumber, setGstNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [documents, setDocuments] = useState<B2BUploadedDoc[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAttachDoc = (
    documentType: B2BUploadedDoc["documentType"],
    fileName: string
  ) => {
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.documentType !== documentType);
      return [
        ...filtered,
        { documentType, fileName, fileSizeLabel: "Ready for upload" },
      ];
    });
    setErrorMessage(null);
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
      businessAddress,
      documents,
    });

    if (!validation.valid) {
      setErrorMessage(validation.error ?? "Please check your business details.");
      return;
    }

    setSubmitting(true);
    try {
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
            businessType,
            gstNumber: gstNumber.trim().toUpperCase() || null,
            panNumber: panNumber.trim().toUpperCase() || null,
            businessAddress: businessAddress.trim(),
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
      }

      await saveRegisteredMobile(contactNumber.trim());
      onSubmitted({
        referenceCode: `B2B-${Math.floor(1000 + Math.random() * 9000)}`,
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

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Contextual Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={onBack}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <Text style={styles.backGlyph}>←</Text>
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>B2B Registration</Text>
            <Text style={styles.headerSub}>Unlock wholesale pricing</Text>
          </View>
        </View>
        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>Step 2 of 3</Text>
        </View>
      </View>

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

        {/* Business Information */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Business Information</Text>
          <Text style={styles.label}>Registered Business / Shop Name</Text>
          <TextInput
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="e.g. Apex Mobile Care & Spares"
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.input}
          />

          <Text style={styles.label}>Owner Name</Text>
          <TextInput
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Full name of proprietor / partner"
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.input}
          />

          <Text style={styles.label}>Contact Number (10-digit)</Text>
          <TextInput
            value={contactNumber}
            onChangeText={setContactNumber}
            placeholder="9876543210"
            placeholderTextColor={COLORS.onSurfaceVariant}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Business Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="owner@shopname.com"
            placeholderTextColor={COLORS.onSurfaceVariant}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Business Category</Text>
          <View style={styles.chipRow}>
            {BUSINESS_CATEGORIES.map((cat) => {
              const selected = businessType === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setBusinessType(cat)}
                  style={[styles.catChip, selected && styles.catChipActive]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      selected && styles.catChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Business Address</Text>
          <TextInput
            value={businessAddress}
            onChangeText={setBusinessAddress}
            placeholder="Shop No, Street, City, State, PIN"
            placeholderTextColor={COLORS.onSurfaceVariant}
            multiline
            style={[styles.input, styles.textArea]}
          />
        </View>

        {/* GST & PAN Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>GST &amp; PAN Details</Text>
          <Text style={styles.label}>GSTIN (15-digit, where applicable)</Text>
          <TextInput
            value={gstNumber}
            onChangeText={(t) => setGstNumber(t.toUpperCase())}
            placeholder="27AABCU9603R1ZM"
            placeholderTextColor={COLORS.onSurfaceVariant}
            autoCapitalize="characters"
            maxLength={15}
            style={[styles.input, styles.monoInput]}
          />

          <Text style={styles.label}>Business PAN Number</Text>
          <TextInput
            value={panNumber}
            onChangeText={(t) => setPanNumber(t.toUpperCase())}
            placeholder="AABCU9603R"
            placeholderTextColor={COLORS.onSurfaceVariant}
            autoCapitalize="characters"
            maxLength={10}
            style={[styles.input, styles.monoInput]}
          />
        </View>

        {/* Business Documents */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Business Documents</Text>
          <View style={styles.uploadBox}>
            <View style={styles.uploadMeta}>
              <Text style={styles.uploadTitle}>
                {gstDoc ? gstDoc.fileName : "GST Certificate (PDF/Image)"}
              </Text>
              <Text style={styles.uploadSub}>
                {gstDoc ? gstDoc.fileSizeLabel : "PDF, JPG, or PNG (max 5 MB)"}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                handleAttachDoc("GST_CERTIFICATE", "GST_Certificate.pdf")
              }
              style={styles.uploadBtn}
            >
              <Text style={styles.uploadBtnText}>
                {gstDoc ? "Replace" : "Attach"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.uploadBox}>
            <View style={styles.uploadMeta}>
              <Text style={styles.uploadTitle}>
                {licenseDoc
                  ? licenseDoc.fileName
                  : "Shop Act / Trade License"}
              </Text>
              <Text style={styles.uploadSub}>
                {licenseDoc
                  ? licenseDoc.fileSizeLabel
                  : "PDF, JPG, or PNG (max 5 MB)"}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                handleAttachDoc("SHOP_LICENSE", "Shop_Trade_License.jpg")
              }
              style={styles.uploadBtn}
            >
              <Text style={styles.uploadBtnText}>
                {licenseDoc ? "Replace" : "Attach"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Submit Bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={styles.submitBtn}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.submitBtnText}>Submit B2B Application →</Text>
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
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, color: COLORS.onSurface, fontWeight: "700" },
  headerTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  stepPill: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 32 },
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
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface, marginTop: 4 },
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
  textArea: { minHeight: 72, textAlignVertical: "top" },
  monoInput: { letterSpacing: 0.8, fontWeight: "600" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 4 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  catChipActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  catChipText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
  catChipTextActive: { color: COLORS.onPrimaryContainer },
  uploadBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    padding: 12,
    gap: 10,
  },
  uploadMeta: { flex: 1 },
  uploadTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  uploadSub: { fontSize: 11, color: COLORS.onSurfaceVariant, marginTop: 2 },
  uploadBtn: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  uploadBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
