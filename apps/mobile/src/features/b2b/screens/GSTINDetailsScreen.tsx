import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface GSTINDetailsFormData {
  gstinNumber: string;
  registeredBusinessName: string;
  gstType: "regular" | "composition" | "unregistered";
}

interface GSTINDetailsScreenProps {
  initialData?: Partial<GSTINDetailsFormData>;
  onBack: () => void;
  onContinue: (data: GSTINDetailsFormData) => void;
  onSkip?: () => void;
  onSaveAndExit?: (data: Partial<GSTINDetailsFormData>) => void;
}

export function GSTINDetailsScreen({
  initialData,
  onBack,
  onContinue,
  onSkip,
  onSaveAndExit,
}: GSTINDetailsScreenProps) {
  const [formData, setFormData] = useState<GSTINDetailsFormData>({
    gstinNumber: initialData?.gstinNumber || "",
    registeredBusinessName: initialData?.registeredBusinessName || "",
    gstType: initialData?.gstType || "regular",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof GSTINDetailsFormData, string>>>({});

  const updateField = (field: keyof GSTINDetailsFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateGSTIN = (gstin: string): boolean => {
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstinRegex.test(gstin);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof GSTINDetailsFormData, string>> = {};

    if (formData.gstType !== "unregistered") {
      if (!formData.gstinNumber.trim()) {
        newErrors.gstinNumber = "GSTIN is required for GST registered businesses";
      } else if (!validateGSTIN(formData.gstinNumber)) {
        newErrors.gstinNumber = "Invalid GSTIN format (15 characters)";
      }

      if (!formData.registeredBusinessName.trim()) {
        newErrors.registeredBusinessName = "Business name is required";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = () => {
    if (validateForm()) {
      onContinue(formData);
    }
  };

  const handleSaveAndExit = () => {
    if (onSaveAndExit) {
      onSaveAndExit(formData);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>GSTIN Details</Text>
          <Text style={styles.headerSubtitle}>Step 4 of 5</Text>
        </View>
        {onSaveAndExit && (
          <Pressable onPress={handleSaveAndExit}>
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ðŸ“‹</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>GST Registration</Text>
            <Text style={styles.infoText}>
              Provide your GSTIN for GST invoices and input tax credit.
              If not GST registered, select "Unregistered" option.
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          {/* GST Type */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              GST Registration Status <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.radioGroup}>
              <Pressable
                onPress={() => updateField("gstType", "regular")}
                style={styles.radioOption}
              >
                <View style={styles.radio}>
                  {formData.gstType === "regular" && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <View style={styles.radioContent}>
                  <Text style={styles.radioLabel}>Regular GST</Text>
                  <Text style={styles.radioHint}>For regular taxpayers</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => updateField("gstType", "composition")}
                style={styles.radioOption}
              >
                <View style={styles.radio}>
                  {formData.gstType === "composition" && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <View style={styles.radioContent}>
                  <Text style={styles.radioLabel}>Composition Scheme</Text>
                  <Text style={styles.radioHint}>Turnover below â‚¹1.5 Cr</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => updateField("gstType", "unregistered")}
                style={styles.radioOption}
              >
                <View style={styles.radio}>
                  {formData.gstType === "unregistered" && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <View style={styles.radioContent}>
                  <Text style={styles.radioLabel}>Not GST Registered</Text>
                  <Text style={styles.radioHint}>Turnover below â‚¹40 Lakhs</Text>
                </View>
              </Pressable>
            </View>
          </View>

          {formData.gstType !== "unregistered" && (
            <>
              {/* GSTIN Number */}
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>
                  GSTIN Number <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  value={formData.gstinNumber}
                  onChangeText={(value) =>
                    updateField("gstinNumber", value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                  }
                  placeholder="22AAAAA0000A1Z5"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  style={[styles.input, errors.gstinNumber && styles.inputError]}
                  autoCapitalize="characters"
                  maxLength={15}
                />
                {errors.gstinNumber && (
                  <Text style={styles.errorText}>{errors.gstinNumber}</Text>
                )}
                <Text style={styles.hint}>
                  Enter 15-character GSTIN number
                </Text>
              </View>

              {/* Business Name */}
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>
                  Registered Business Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  value={formData.registeredBusinessName}
                  onChangeText={(value) => updateField("registeredBusinessName", value)}
                  placeholder="As per GST certificate"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  style={[
                    styles.input,
                    errors.registeredBusinessName && styles.inputError,
                  ]}
                />
                {errors.registeredBusinessName && (
                  <Text style={styles.errorText}>
                    {errors.registeredBusinessName}
                  </Text>
                )}
                <Text style={styles.hint}>
                  Enter name exactly as it appears on GST certificate
                </Text>
              </View>
            </>
          )}

          {formData.gstType === "unregistered" && (
            <View style={styles.unregisteredCard}>
              <Text style={styles.unregisteredTitle}>
                Not GST Registered
              </Text>
              <Text style={styles.unregisteredText}>
                You can still register as a B2B customer. However, GST invoices
                and input tax credit will not be available for your purchases.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.benefitsCard}>
          <Text style={styles.benefitsTitle}>âœ“ Benefits with GST</Text>
          <View style={styles.benefitsList}>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>â€¢</Text>
              <Text style={styles.benefitText}>
                Get GST invoices for all purchases
              </Text>
            </View>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>â€¢</Text>
              <Text style={styles.benefitText}>
                Claim input tax credit
              </Text>
            </View>
            <View style={styles.benefitItem}>
              <Text style={styles.benefitIcon}>â€¢</Text>
              <Text style={styles.benefitText}>
                Easier business accounting
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.secureCard}>
          <Text style={styles.secureIcon}>ðŸ”’</Text>
          <Text style={styles.secureText}>
            Your GST details are encrypted and verified with GSTN database.
            We ensure complete data security.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {onSkip && (
          <Pressable onPress={onSkip} style={styles.skipBtn}>
            <Text style={styles.skipBtnText}>Skip for Now</Text>
          </Pressable>
        )}
        <Pressable onPress={handleContinue} style={styles.continueBtn}>
          <Text style={styles.continueBtnText}>Continue</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: {
    fontSize: 20,
    color: COLORS.onSurface,
  },
  headerCenter: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  saveText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  infoCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.infoContainer,
    borderRadius: 12,
    padding: 16,
  },
  infoIcon: {
    fontSize: 24,
  },
  infoContent: {
    flex: 1,
    gap: 6,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 16,
  },
  form: {
    gap: 20,
  },
  fieldContainer: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  required: {
    color: COLORS.error,
  },
  radioGroup: {
    gap: 10,
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    padding: 14,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  radioContent: {
    flex: 1,
    gap: 2,
  },
  radioLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  radioHint: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
  },
  hint: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  unregisteredCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 12,
    padding: 16,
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
    lineHeight: 16,
  },
  benefitsCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  benefitsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  benefitsList: {
    gap: 8,
  },
  benefitItem: {
    flexDirection: "row",
    gap: 8,
  },
  benefitIcon: {
    fontSize: 14,
    color: COLORS.onSuccessContainer,
  },
  benefitText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.onSuccessContainer,
    lineHeight: 16,
  },
  secureCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 12,
    padding: 14,
  },
  secureIcon: {
    fontSize: 20,
  },
  secureText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    lineHeight: 15,
  },
  footer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  skipBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerHigh,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  skipBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  continueBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
