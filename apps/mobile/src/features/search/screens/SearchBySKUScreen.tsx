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

interface SearchBySKUScreenProps {
  onSearch: (sku: string) => void;
  onBack: () => void;
  onScanBarcode?: () => void;
}

export function SearchBySKUScreen({
  onSearch,
  onBack,
  onScanBarcode,
}: SearchBySKUScreenProps) {
  const [sku, setSku] = useState("");

  const handleSearch = () => {
    if (sku.trim()) {
      onSearch(sku.trim().toUpperCase());
    }
  };

  const recentSKUs = ["IP14-LCD-001", "SM-BAT-A54", "XM-BP-RN10", "OP-CP-9PRO"];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Search by SKU</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Input Section */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Enter SKU Code</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={sku}
              onChangeText={(text) => setSku(text.toUpperCase())}
              onSubmitEditing={handleSearch}
              placeholder="e.g., IP14-LCD-001"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.input}
              autoCapitalize="characters"
              autoFocus
              returnKeyType="search"
            />
            {onScanBarcode && (
              <Pressable onPress={onScanBarcode} style={styles.scanButton}>
                <Text style={styles.scanIcon}>ðŸ“·</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={handleSearch}
            style={[styles.searchButton, !sku.trim() && styles.searchButtonDisabled]}
            disabled={!sku.trim()}
          >
            <Text style={styles.searchButtonText}>Search SKU</Text>
          </Pressable>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>ðŸ“‹ About SKU Search</Text>
          <Text style={styles.infoText}>
            SKU (Stock Keeping Unit) is a unique product code. Use this for exact
            product matching. Find SKU codes on:
          </Text>
          <Text style={styles.infoItem}>â€¢ Product packaging</Text>
          <Text style={styles.infoItem}>â€¢ Previous invoices</Text>
          <Text style={styles.infoItem}>â€¢ Product labels</Text>
          <Text style={styles.infoItem}>â€¢ Our catalog PDFs</Text>
        </View>

        {/* Recent SKUs */}
        {recentSKUs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent SKU Searches</Text>
            <View style={styles.skuGrid}>
              {recentSKUs.map((skuCode, index) => (
                <Pressable
                  key={index}
                  onPress={() => {
                    setSku(skuCode);
                    onSearch(skuCode);
                  }}
                  style={styles.skuCard}
                >
                  <Text style={styles.skuIcon}>ðŸ”–</Text>
                  <Text style={styles.skuCode}>{skuCode}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Format Examples */}
        <View style={styles.examplesCard}>
          <Text style={styles.examplesTitle}>SKU Format Examples</Text>
          <View style={styles.exampleRow}>
            <Text style={styles.exampleLabel}>iPhone:</Text>
            <Text style={styles.exampleValue}>IP14-LCD-001</Text>
          </View>
          <View style={styles.exampleRow}>
            <Text style={styles.exampleLabel}>Samsung:</Text>
            <Text style={styles.exampleValue}>SM-BAT-A54</Text>
          </View>
          <View style={styles.exampleRow}>
            <Text style={styles.exampleLabel}>Xiaomi:</Text>
            <Text style={styles.exampleValue}>XM-BP-RN10</Text>
          </View>
          <View style={styles.exampleRow}>
            <Text style={styles.exampleLabel}>OnePlus:</Text>
            <Text style={styles.exampleValue}>OP-CP-9PRO</Text>
          </View>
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
  inputSection: {
    gap: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
    fontFamily: "monospace",
  },
  scanButton: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  scanIcon: {
    fontSize: 24,
  },
  searchButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  searchButtonDisabled: {
    opacity: 0.5,
  },
  searchButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  infoCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 10,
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
  infoItem: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  skuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  skuCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  skuIcon: {
    fontSize: 20,
  },
  skuCode: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    fontFamily: "monospace",
  },
  examplesCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  examplesTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  exampleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  exampleLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  exampleValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
    fontFamily: "monospace",
  },
});
