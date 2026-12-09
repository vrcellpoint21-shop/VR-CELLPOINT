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

interface Address {
  id?: string;
  name: string;
  mobile: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  addressType: "home" | "work" | "other";
  isDefault: boolean;
}

interface AddEditAddressScreenProps {
  mode: "add" | "edit";
  existingAddress?: Address;
  onSave: (address: Address) => void;
  onBack: () => void;
}

export function AddEditAddressScreen({
  mode,
  existingAddress,
  onSave,
  onBack,
}: AddEditAddressScreenProps) {
  const [formData, setFormData] = useState<Address>(
    existingAddress || {
      name: "",
      mobile: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      pincode: "",
      addressType: "home",
      isDefault: false,
    }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateField = (field: keyof Address, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Full name is required";
    }

    const mobileRegex = /^\d{10}$/;
    if (!mobileRegex.test(formData.mobile)) {
      newErrors.mobile = "Enter valid 10-digit mobile number";
    }

    if (!formData.addressLine1.trim()) {
      newErrors.addressLine1 = "Address line 1 is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    const pincodeRegex = /^\d{6}$/;
    if (!pincodeRegex.test(formData.pincode)) {
      newErrors.pincode = "Enter valid 6-digit pincode";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validate()) {
      onSave(formData);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {mode === "add" ? "Add New Address" : "Edit Address"}
        </Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Contact Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Details</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Full Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.name}
              onChangeText={(text) => updateField("name", text)}
              placeholder="Enter full name"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.name && styles.inputError]}
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Mobile Number <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.mobile}
              onChangeText={(text) => updateField("mobile", text.replace(/[^0-9]/g, ""))}
              placeholder="10-digit mobile number"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.mobile && styles.inputError]}
              keyboardType="phone-pad"
              maxLength={10}
            />
            {errors.mobile && <Text style={styles.errorText}>{errors.mobile}</Text>}
          </View>
        </View>

        {/* Address Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Address Details</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Address Line 1 <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.addressLine1}
              onChangeText={(text) => updateField("addressLine1", text)}
              placeholder="House no, Building name"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.addressLine1 && styles.inputError]}
            />
            {errors.addressLine1 && (
              <Text style={styles.errorText}>{errors.addressLine1}</Text>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Address Line 2 (Optional)</Text>
            <TextInput
              value={formData.addressLine2}
              onChangeText={(text) => updateField("addressLine2", text)}
              placeholder="Road name, Area, Colony"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldRow}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>
                City <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={formData.city}
                onChangeText={(text) => updateField("city", text)}
                placeholder="City"
                placeholderTextColor={COLORS.onSurfaceVariant}
                style={[styles.input, errors.city && styles.inputError]}
              />
              {errors.city && <Text style={styles.errorText}>{errors.city}</Text>}
            </View>

            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>
                Pincode <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={formData.pincode}
                onChangeText={(text) => updateField("pincode", text.replace(/[^0-9]/g, ""))}
                placeholder="6-digit"
                placeholderTextColor={COLORS.onSurfaceVariant}
                style={[styles.input, errors.pincode && styles.inputError]}
                keyboardType="number-pad"
                maxLength={6}
              />
              {errors.pincode && <Text style={styles.errorText}>{errors.pincode}</Text>}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              State <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={formData.state}
              onChangeText={(text) => updateField("state", text)}
              placeholder="State"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[styles.input, errors.state && styles.inputError]}
            />
            {errors.state && <Text style={styles.errorText}>{errors.state}</Text>}
          </View>
        </View>

        {/* Address Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Save Address As</Text>
          <View style={styles.addressTypeRow}>
            {(["home", "work", "other"] as const).map((type) => (
              <Pressable
                key={type}
                onPress={() => updateField("addressType", type)}
                style={[
                  styles.typeChip,
                  formData.addressType === type && styles.typeChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    formData.addressType === type && styles.typeChipTextActive,
                  ]}
                >
                  {type === "home" ? "ðŸ " : type === "work" ? "ðŸ’¼" : "ðŸ“"} {type.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Default Address */}
        <Pressable
          onPress={() => updateField("isDefault", !formData.isDefault)}
          style={styles.checkboxRow}
        >
          <View style={[styles.checkbox, formData.isDefault && styles.checkboxChecked]}>
            {formData.isDefault && <Text style={styles.checkmark}>âœ“</Text>}
          </View>
          <Text style={styles.checkboxLabel}>Set as default address</Text>
        </Pressable>

        {/* Save Button */}
        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>
            {mode === "add" ? "Save Address" : "Update Address"}
          </Text>
        </Pressable>
      </ScrollView>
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
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  required: {
    color: COLORS.error,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: 11,
    color: COLORS.error,
    fontWeight: "500",
  },
  addressTypeRow: {
    flexDirection: "row",
    gap: 10,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
  },
  typeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  typeChipTextActive: {
    color: COLORS.onPrimary,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkmark: {
    color: COLORS.onPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
