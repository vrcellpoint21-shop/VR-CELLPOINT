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

interface B2BCreditLimitRequestScreenProps {
  currentLimit: number;
  utilizedAmount: number;
  businessName: string;
  onBack: () => void;
  onSubmitRequest: (requestedLimit: number, justification: string) => void;
}

export function B2BCreditLimitRequestScreen({
  currentLimit = 500000,
  utilizedAmount = 320000,
  businessName = "ABC Traders Pvt Ltd",
  onBack,
  onSubmitRequest,
}: B2BCreditLimitRequestScreenProps) {
  const [requestedLimit, setRequestedLimit] = useState("");
  const [justification, setJustification] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const availableCredit = currentLimit - utilizedAmount;
  const utilizationPercent = Math.round((utilizedAmount / currentLimit) * 100);

  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};

    const limitNum = parseInt(requestedLimit, 10);
    if (!requestedLimit || isNaN(limitNum)) {
      newErrors.requestedLimit = "Please enter a valid credit limit";
    } else if (limitNum <= currentLimit) {
      newErrors.requestedLimit = `Requested limit must be greater than current â‚¹${(currentLimit / 1000).toFixed(0)}K`;
    } else if (limitNum > 10000000) {
      newErrors.requestedLimit = "Maximum credit limit is â‚¹1 Crore";
    }

    if (!justification.trim()) {
      newErrors.justification = "Please provide business justification";
    } else if (justification.trim().length < 50) {
      newErrors.justification = "Justification must be at least 50 characters";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmitRequest(limitNum, justification.trim());
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Request Credit Limit Increase</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Status */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Current Credit Status</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusItem}>
              <Text style={styles.statusValue}>â‚¹{(currentLimit / 1000).toFixed(0)}K</Text>
              <Text style={styles.statusSubtext}>Total Limit</Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={[styles.statusValue, styles.statusValueUsed]}>
                â‚¹{(utilizedAmount / 1000).toFixed(0)}K
              </Text>
              <Text style={styles.statusSubtext}>Utilized</Text>
            </View>
            <View style={styles.statusItem}>
              <Text style={[styles.statusValue, styles.statusValueAvailable]}>
                â‚¹{(availableCredit / 1000).toFixed(0)}K
              </Text>
              <Text style={styles.statusSubtext}>Available</Text>
            </View>
          </View>

          {/* Utilization Bar */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${utilizationPercent}%`,
                    backgroundColor:
                      utilizationPercent > 80
                        ? COLORS.error
                        : utilizationPercent > 60
                        ? COLORS.warning
                        : COLORS.success,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressBarLabel}>{utilizationPercent}% utilized</Text>
          </View>
        </View>

        {/* Request Form */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Request Details</Text>

          {/* Business Name (read-only) */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Business Name</Text>
            <View style={styles.readOnlyField}>
              <Text style={styles.readOnlyText}>{businessName}</Text>
            </View>
          </View>

          {/* Requested Limit */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Requested Credit Limit <Text style={styles.required}>*</Text>
            </Text>
            <View
              style={[
                styles.inputContainer,
                errors.requestedLimit && styles.inputContainerError,
              ]}
            >
              <Text style={styles.currencyPrefix}>â‚¹</Text>
              <TextInput
                value={requestedLimit}
                onChangeText={(text) => {
                  setRequestedLimit(text.replace(/[^0-9]/g, ""));
                  if (errors.requestedLimit) {
                    setErrors({ ...errors, requestedLimit: "" });
                  }
                }}
                placeholder="Enter amount (e.g., 1000000)"
                placeholderTextColor={COLORS.onSurfaceVariant}
                style={styles.input}
                keyboardType="number-pad"
                maxLength={8}
              />
            </View>
            {errors.requestedLimit && (
              <Text style={styles.errorText}>{errors.requestedLimit}</Text>
            )}
            <Text style={styles.hintText}>
              Minimum increase: â‚¹{((currentLimit + 100000) / 1000).toFixed(0)}K
            </Text>
          </View>

          {/* Business Justification */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Business Justification <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={justification}
              onChangeText={(text) => {
                setJustification(text);
                if (errors.justification) {
                  setErrors({ ...errors, justification: "" });
                }
              }}
              placeholder="Explain why you need a higher credit limit (minimum 50 characters)"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={[
                styles.textArea,
                errors.justification && styles.textAreaError,
              ]}
              multiline
              numberOfLines={6}
              maxLength={500}
              textAlignVertical="top"
            />
            {errors.justification && (
              <Text style={styles.errorText}>{errors.justification}</Text>
            )}
            <Text style={styles.hintText}>
              {justification.length}/500 characters
            </Text>
          </View>
        </View>

        {/* Information Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>ðŸ“‹ Review Process</Text>
          <Text style={styles.infoText}>
            â€¢ Credit limit requests are reviewed within 2-3 business days{"\n"}
            â€¢ We may contact you for additional documents{"\n"}
            â€¢ Approval is based on payment history and business profile{"\n"}
            â€¢ You'll receive an email notification with the decision
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable onPress={handleSubmit} style={styles.submitButton}>
            <Text style={styles.submitButtonText}>Submit Request</Text>
          </Pressable>

          <Pressable onPress={onBack} style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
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
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 16,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    textTransform: "uppercase",
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statusItem: {
    alignItems: "center",
    gap: 4,
  },
  statusValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  statusValueUsed: {
    color: COLORS.warning,
  },
  statusValueAvailable: {
    color: COLORS.success,
  },
  statusSubtext: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  progressBarContainer: {
    gap: 6,
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceContainerHigh,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressBarLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    textAlign: "right",
  },
  section: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  required: {
    color: COLORS.error,
  },
  readOnlyField: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  readOnlyText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
  },
  inputContainerError: {
    borderColor: COLORS.error,
  },
  currencyPrefix: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  textArea: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    fontSize: 14,
    color: COLORS.onSurface,
    minHeight: 120,
  },
  textAreaError: {
    borderColor: COLORS.error,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: "500",
  },
  hintText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  infoCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  actions: {
    gap: 12,
    paddingTop: 8,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  cancelButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
