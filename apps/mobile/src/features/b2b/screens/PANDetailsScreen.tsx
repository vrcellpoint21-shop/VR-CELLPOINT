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

interface PANDetailsFormData {
  panNumber: string;
  nameOnPAN: string;
  panHolderType: "individual" | "company";
}

interface PANDetailsScreenProps {
  initialData?: Partial<PANDetailsFormData>;
  onBack: () => void;
  onContinue: (data: PANDetailsFormData) => void;
  onSkip?: () => void;
  onSaveAndExit?: (data: Partial<PANDetailsFormData>) => void;
}

export function PANDetailsScreen({
  initialData,
  onBack,
  onContinue,
  onSkip,
  onSaveAndExit,
}: PANDetailsScreenProps) {
  const [formData, setFormData] = useState<PANDetailsFormData>({
    panNumber: initialData?.panNumber || "",
    nameOnPAN: initialData?.nameOnPAN || "",
    panHolderType: initialData?.panHolderType || "company",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof PANDetailsFormData, string>>>({});

  const updateField = (field: keyof PANDetailsFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validatePAN = (pan: string): boolean => {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(pan);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof PANDetailsFormData, string>> = {};

    if (!formData.panNumber.trim()) {
      newErrors.panNumber = "PAN number is required";
    } else if (!validatePAN(formData.panNumber)) {
      newErrors.panNumber = "Invalid PAN format (e.g., ABCDE1234F)";
    }

    if (!formData.nameOnPAN.trim()) {
      newErrors.nameOnPAN = "Name as per PAN is required";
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
          <Text style={styles.headerTitle}>PAN Details</Text>
          <Text style={styles.headerSubtitle}>Step 3 of 5</Text>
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
          <Text style={styles.infoIcon}>ðŸ†”</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Why PAN is Required</Text>
            <Text style={styles.infoText}>
              PAN is mandatory for B2B transactions and GST compliance.
              Your details will be verified with government records.
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          {/* PAN Holder Type */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              PAN Type <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.radioGroup}>
              <Pressable
                onPress={() => updateField("panHolderType", "company")}
                style={styles.radioOption}
              >
                <View style={styles.radio}>
                  {formData.panHolderType === "company" && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.radioLabel}>Company PAN</Text>
              </Pressable>

              <Pressable
                onPress={() => updateField("panHolderType", "individual")}
                style={styles.radioOption}
              >
                <View style={styles.radio}>
                  {formData.panHolderType === "individual" && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.radioLabel}>Individual/Proprietor PAN</Text>
              </Pressable>
            </View>
          </View>

          {/* PAN Number */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              PAN Number <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.panNumber}
              onChangeText={(value) =>
                updateField("panNumber", value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
              }
              placeholder="ABCDE1234F"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.panNumber && styles.inputError]}
              autoCapitalize="characters"
              maxLength={10}
            />
            {errors.panNumber && (
              <Text style={styles.errorText}>{errors.panNumber}</Text>
            )}
            <Text style={styles.hint}>
              Enter 10-character PAN in format: ABCDE1234F
            </Text>
          </View>

          {/* Name on PAN */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Name as per PAN <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.nameOnPAN}
              onChangeText={(value) => updateField("nameOnPAN", value)}
              placeholder={
                formData.panHolderType === "company"
                  ? "Company Name"
                  : "Full Name"
              }
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.nameOnPAN && styles.inputError]}
            />
            {errors.nameOnPAN && (
              <Text style={styles.errorText}>{errors.nameOnPAN}</Text>
            )}
            <Text style={styles.hint}>
              Enter name exactly as it appears on PAN card
            </Text>
          </View>
        </View>

        <View style={styles.verificationCard}>
          <Text style={styles.verificationTitle}>âœ“ Verification Process</Text>
          <Text style={styles.verificationText}>
            Your PAN details will be verified with government databases.
            This usually takes 1-2 business days.
          </Text>
        </View>

        <View style={styles.secureCard}>
          <Text style={styles.secureIcon}>ðŸ”’</Text>
          <Text style={styles.secureText}>
            Your PAN details are encrypted and stored securely. We never share
            this information with third parties.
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
    gap: 12,
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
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
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  radioLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.onSurface,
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
  verificationCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  verificationTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  verificationText: {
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
