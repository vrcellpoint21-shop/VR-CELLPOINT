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

interface BusinessAddressFormData {
  buildingName: string;
  street: string;
  area: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

interface BusinessAddressScreenProps {
  initialData?: Partial<BusinessAddressFormData>;
  onBack: () => void;
  onContinue: (data: BusinessAddressFormData) => void;
  onSaveAndExit?: (data: Partial<BusinessAddressFormData>) => void;
}

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export function BusinessAddressScreen({
  initialData,
  onBack,
  onContinue,
  onSaveAndExit,
}: BusinessAddressScreenProps) {
  const [formData, setFormData] = useState<BusinessAddressFormData>({
    buildingName: initialData?.buildingName || "",
    street: initialData?.street || "",
    area: initialData?.area || "",
    landmark: initialData?.landmark || "",
    city: initialData?.city || "",
    state: initialData?.state || "",
    pincode: initialData?.pincode || "",
    country: initialData?.country || "India",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof BusinessAddressFormData, string>>>({});
  const [showStatePicker, setShowStatePicker] = useState(false);

  const updateField = (field: keyof BusinessAddressFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof BusinessAddressFormData, string>> = {};

    if (!formData.buildingName.trim()) {
      newErrors.buildingName = "Building name is required";
    }
    if (!formData.street.trim()) {
      newErrors.street = "Street address is required";
    }
    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }
    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }
    if (!formData.pincode.trim()) {
      newErrors.pincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Invalid pincode format";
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
          <Text style={styles.headerTitle}>Business Address</Text>
          <Text style={styles.headerSubtitle}>Step 2 of 5</Text>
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
          <Text style={styles.infoIcon}>ðŸ“</Text>
          <Text style={styles.infoText}>
            Enter your registered business address as per official documents
          </Text>
        </View>

        <View style={styles.form}>
          {/* Building Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Building/Office Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.buildingName}
              onChangeText={(value) => updateField("buildingName", value)}
              placeholder="e.g., Tech Park Building"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.buildingName && styles.inputError]}
            />
            {errors.buildingName && (
              <Text style={styles.errorText}>{errors.buildingName}</Text>
            )}
          </View>

          {/* Street */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Street Address <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.street}
              onChangeText={(value) => updateField("street", value)}
              placeholder="e.g., 123 Main Street"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.street && styles.inputError]}
            />
            {errors.street && (
              <Text style={styles.errorText}>{errors.street}</Text>
            )}
          </View>

          {/* Area */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Area/Locality</Text>
            <TextInput
              value={formData.area}
              onChangeText={(value) => updateField("area", value)}
              placeholder="e.g., Whitefield"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.input}
            />
          </View>

          {/* Landmark */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Landmark (Optional)</Text>
            <TextInput
              value={formData.landmark}
              onChangeText={(value) => updateField("landmark", value)}
              placeholder="e.g., Near Metro Station"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.input}
            />
          </View>

          {/* City */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              City <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.city}
              onChangeText={(value) => updateField("city", value)}
              placeholder="e.g., Bangalore"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.city && styles.inputError]}
            />
            {errors.city && (
              <Text style={styles.errorText}>{errors.city}</Text>
            )}
          </View>

          {/* State */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              State <Text style={styles.required}>*</Text>
            </Text>
            <Pressable
              onPress={() => setShowStatePicker(!showStatePicker)}
              style={[styles.picker, errors.state && styles.inputError]}
            >
              <Text
                style={[
                  styles.pickerText,
                  !formData.state && styles.pickerPlaceholder,
                ]}
              >
                {formData.state || "Select state"}
              </Text>
              <Text style={styles.pickerIcon}>â–¼</Text>
            </Pressable>
            {showStatePicker && (
              <View style={styles.pickerDropdown}>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                  style={styles.pickerScroll}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                >
                  {INDIAN_STATES.map((state) => (
                    <Pressable
                      key={state}
                      onPress={() => {
                        updateField("state", state);
                        setShowStatePicker(false);
                      }}
                      style={styles.pickerOption}
                    >
                      <Text style={styles.pickerOptionText}>{state}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
            {errors.state && (
              <Text style={styles.errorText}>{errors.state}</Text>
            )}
          </View>

          {/* Pincode */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Pincode <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.pincode}
              onChangeText={(value) => updateField("pincode", value.replace(/\D/g, ""))}
              placeholder="e.g., 560066"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.pincode && styles.inputError]}
              keyboardType="number-pad"
              maxLength={6}
            />
            {errors.pincode && (
              <Text style={styles.errorText}>{errors.pincode}</Text>
            )}
          </View>

          {/* Country */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Country</Text>
            <TextInput
              value={formData.country}
              editable={false}
              style={[styles.input, styles.inputDisabled]}
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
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
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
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
  inputDisabled: {
    backgroundColor: COLORS.surfaceContainerLow,
    color: COLORS.onSurfaceVariant,
  },
  picker: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerText: {
    fontSize: 14,
    color: COLORS.onSurface,
  },
  pickerPlaceholder: {
    color: COLORS.onSurfaceVariant,
  },
  pickerIcon: {
    fontSize: 10,
    color: COLORS.onSurfaceVariant,
  },
  pickerDropdown: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    marginTop: 4,
    maxHeight: 200,
  },
  pickerScroll: {
    maxHeight: 200,
  },
  pickerOption: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  pickerOptionText: {
    fontSize: 14,
    color: COLORS.onSurface,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  continueBtn: {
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
