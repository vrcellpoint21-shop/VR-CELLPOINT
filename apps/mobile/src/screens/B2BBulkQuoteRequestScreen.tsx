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
import { COLORS } from "../theme/colors";

interface QuoteItem {
  id: string;
  sku: string;
  quantity: number;
}

interface B2BBulkQuoteRequestScreenProps {
  businessName: string;
  onBack: () => void;
  onSubmitQuote: (items: QuoteItem[], notes: string) => void;
}

export function B2BBulkQuoteRequestScreen({
  businessName = "ABC Traders Pvt Ltd",
  onBack,
  onSubmitQuote,
}: B2BBulkQuoteRequestScreenProps) {
  const [items, setItems] = useState<QuoteItem[]>([
    { id: "1", sku: "", quantity: 0 },
  ]);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const addRow = () => {
    setItems([...items, { id: Date.now().toString(), sku: "", quantity: 0 }]);
  };

  const removeRow = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: "sku" | "quantity", value: string | number) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};

    const validItems = items.filter((item) => item.sku.trim() && item.quantity > 0);

    if (validItems.length === 0) {
      newErrors.items = "Please add at least one item with SKU and quantity";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmitQuote(validItems, additionalNotes.trim());
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Bulk Quote Request</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Business Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>Requesting Quote For</Text>
          <Text style={styles.infoValue}>{businessName}</Text>
        </View>

        {/* Instructions */}
        <View style={styles.instructionCard}>
          <Text style={styles.instructionTitle}>📝 How it works</Text>
          <Text style={styles.instructionText}>
            • Enter SKU codes and quantities for the parts you need{"\n"}
            • Our team will prepare a custom quote with best pricing{"\n"}
            • You'll receive the quote via email within 24 hours{"\n"}
            • Review and place the order directly from the quote
          </Text>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Items</Text>
            <Pressable onPress={addRow} style={styles.addButton}>
              <Text style={styles.addButtonText}>+ Add Row</Text>
            </Pressable>
          </View>

          {errors.items && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errors.items}</Text>
            </View>
          )}

          <View style={styles.itemsContainer}>
            {items.map((item, index) => (
              <View key={item.id} style={styles.itemRow}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemNumber}>#{index + 1}</Text>
                  {items.length > 1 && (
                    <Pressable
                      onPress={() => removeRow(item.id)}
                      hitSlop={8}
                      style={styles.removeButton}
                    >
                      <Text style={styles.removeButtonText}>✕</Text>
                    </Pressable>
                  )}
                </View>

                <View style={styles.itemFields}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>SKU Code</Text>
                    <TextInput
                      value={item.sku}
                      onChangeText={(text) => updateItem(item.id, "sku", text.toUpperCase())}
                      placeholder="e.g., IP14-LCD-001"
                      placeholderTextColor={COLORS.onSurfaceVariant}
                      style={styles.input}
                      autoCapitalize="characters"
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Quantity</Text>
                    <TextInput
                      value={item.quantity > 0 ? item.quantity.toString() : ""}
                      onChangeText={(text) => {
                        const qty = parseInt(text, 10);
                        updateItem(item.id, "quantity", isNaN(qty) ? 0 : qty);
                      }}
                      placeholder="0"
                      placeholderTextColor={COLORS.onSurfaceVariant}
                      style={styles.input}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Additional Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Notes (Optional)</Text>
          <TextInput
            value={additionalNotes}
            onChangeText={setAdditionalNotes}
            placeholder="Preferred delivery date, special requirements, etc."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.textArea}
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
          />
          <Text style={styles.hintText}>{additionalNotes.length}/500 characters</Text>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Items</Text>
            <Text style={styles.summaryValue}>
              {items.filter((i) => i.sku.trim() && i.quantity > 0).length}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Quantity</Text>
            <Text style={styles.summaryValue}>
              {items.reduce((sum, item) => sum + item.quantity, 0)} units
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable onPress={handleSubmit} style={styles.submitButton}>
            <Text style={styles.submitButtonText}>Request Quote</Text>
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
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  infoCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  instructionCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  instructionText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 10,
    padding: 12,
  },
  errorBannerText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onErrorContainer,
  },
  itemsContainer: {
    gap: 12,
  },
  itemRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  removeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.errorContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  removeButtonText: {
    fontSize: 14,
    color: COLORS.error,
    fontWeight: "700",
  },
  itemFields: {
    flexDirection: "row",
    gap: 12,
  },
  fieldGroup: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  input: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    minHeight: 100,
  },
  hintText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "right",
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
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
