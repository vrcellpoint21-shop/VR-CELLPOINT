import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomerType, canViewWholesalePrice } from "../lib/auth";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

export interface QuickOrderLine {
  sku: string;
  quantity: number;
}

interface B2BQuickOrderScreenProps {
  customerType: CustomerType;
  onBack: () => void;
  onSubmitLines: (lines: QuickOrderLine[]) => void;
}

export function B2BQuickOrderScreen({
  customerType,
  onBack,
  onSubmitLines,
}: B2BQuickOrderScreenProps) {
  const insets = useSafeAreaInsets();
  const isApprovedB2B = canViewWholesalePrice(customerType);
  const [lines, setLines] = useState<QuickOrderLine[]>([{ sku: "", quantity: 5 }]);
  const [error, setError] = useState<string | null>(null);

  const updateLine = (idx: number, patch: Partial<QuickOrderLine>) => {
    setLines((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const handleSubmit = () => {
    setError(null);
    const validLines = lines
      .map((l) => ({ sku: l.sku.trim().toUpperCase(), quantity: l.quantity }))
      .filter((l) => l.sku.length >= 2 && l.quantity > 0);

    if (validLines.length === 0) {
      setError("Enter at least one valid SKU and quantity.");
      return;
    }
    onSubmitLines(validLines);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>B2B Quick Order Pad</Text>
          <Text style={styles.headerSub}>Rapid SKU entry for bulk spare parts</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {!isApprovedB2B ? (
          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>Wholesale Access Pending</Text>
            <Text style={styles.warningText}>
              Quick-order bulk items will use Retail pricing until your B2B account is approved by an admin.
            </Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          {lines.map((line, idx) => (
            <View key={idx} style={styles.row}>
              <TextInput
                value={line.sku}
                onChangeText={(t) => updateLine(idx, { sku: t.toUpperCase() })}
                placeholder="SKU (e.g. VP-S23U-DSP)"
                autoCapitalize="characters"
                style={[styles.input, styles.skuInput]}
              />
              <TextInput
                value={String(line.quantity)}
                onChangeText={(t) =>
                  updateLine(idx, { quantity: Math.max(1, Number(t) || 1) })
                }
                keyboardType="number-pad"
                placeholder="Qty"
                style={[styles.input, styles.qtyInput]}
              />
            </View>
          ))}

          <Pressable
            onPress={() => setLines((prev) => [...prev, { sku: "", quantity: 5 }])}
            style={styles.addRowBtn}
          >
            <Text style={styles.addRowText}>+ Add Another SKU Row</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable onPress={handleSubmit} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>Add SKUs to Cart</Text>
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
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  warningCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onWarningContainer },
  warningText: { fontSize: 12, color: COLORS.onWarningContainer, lineHeight: 17 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: COLORS.onErrorContainer, fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  row: { flexDirection: "row", gap: 10 },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  skuInput: { flex: 2, fontWeight: "600" },
  qtyInput: { flex: 1, textAlign: "center", fontWeight: "700" },
  addRowBtn: { paddingVertical: 8, alignItems: "center" },
  addRowText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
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
