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

interface PhoneModel {
  id: string;
  brand: string;
  model: string;
  variants: string[];
  partsAvailable: number;
}

interface SearchByModelScreenProps {
  onSelectModel: (brand: string, model: string) => void;
  onBack: () => void;
}

const PHONE_MODELS: PhoneModel[] = [
  {
    id: "1",
    brand: "Apple",
    model: "iPhone 14 Pro",
    variants: ["128GB", "256GB", "512GB", "1TB"],
    partsAvailable: 45,
  },
  {
    id: "2",
    brand: "Apple",
    model: "iPhone 14",
    variants: ["128GB", "256GB", "512GB"],
    partsAvailable: 42,
  },
  {
    id: "3",
    brand: "Samsung",
    model: "Galaxy S23 Ultra",
    variants: ["256GB", "512GB", "1TB"],
    partsAvailable: 38,
  },
  {
    id: "4",
    brand: "Samsung",
    model: "Galaxy A54",
    variants: ["128GB", "256GB"],
    partsAvailable: 36,
  },
  {
    id: "5",
    brand: "Xiaomi",
    model: "Redmi Note 12 Pro",
    variants: ["128GB", "256GB"],
    partsAvailable: 32,
  },
  {
    id: "6",
    brand: "OnePlus",
    model: "OnePlus 11",
    variants: ["128GB", "256GB"],
    partsAvailable: 28,
  },
];

export function SearchByModelScreen({
  onSelectModel,
  onBack,
}: SearchByModelScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);

  const brands = Array.from(new Set(PHONE_MODELS.map((m) => m.brand)));

  const filteredModels = PHONE_MODELS.filter((model) => {
    const matchesSearch =
      !searchQuery ||
      model.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      model.brand.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesBrand = !selectedBrand || model.brand === selectedBrand;

    return matchesSearch && matchesBrand;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Search by Model</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search phone model..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Brand Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.brandsRow}
        >
          <Pressable
            onPress={() => setSelectedBrand(null)}
            style={[styles.brandPill, !selectedBrand && styles.brandPillActive]}
          >
            <Text
              style={[styles.brandPillText, !selectedBrand && styles.brandPillTextActive]}
            >
              All
            </Text>
          </Pressable>
          {brands.map((brand) => (
            <Pressable
              key={brand}
              onPress={() => setSelectedBrand(brand)}
              style={[
                styles.brandPill,
                selectedBrand === brand && styles.brandPillActive,
              ]}
            >
              <Text
                style={[
                  styles.brandPillText,
                  selectedBrand === brand && styles.brandPillTextActive,
                ]}
              >
                {brand}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredModels.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📱</Text>
            <Text style={styles.emptyTitle}>No models found</Text>
            <Text style={styles.emptySub}>Try a different search term or brand</Text>
          </View>
        ) : (
          <View style={styles.modelsList}>
            {filteredModels.map((model) => (
              <Pressable
                key={model.id}
                onPress={() => onSelectModel(model.brand, model.model)}
                style={styles.modelCard}
              >
                <View style={styles.modelIconBox}>
                  <Text style={styles.modelIcon}>📱</Text>
                </View>

                <View style={styles.modelContent}>
                  <Text style={styles.modelBrand}>{model.brand}</Text>
                  <Text style={styles.modelName}>{model.model}</Text>
                  <View style={styles.modelMeta}>
                    <Text style={styles.modelVariants}>
                      {model.variants.length} variants
                    </Text>
                    <Text style={styles.modelDot}>•</Text>
                    <Text style={styles.modelParts}>
                      {model.partsAvailable} parts
                    </Text>
                  </View>

                  {/* Variants Pills */}
                  <View style={styles.variantsRow}>
                    {model.variants.slice(0, 3).map((variant, idx) => (
                      <View key={idx} style={styles.variantPill}>
                        <Text style={styles.variantText}>{variant}</Text>
                      </View>
                    ))}
                    {model.variants.length > 3 && (
                      <View style={styles.variantPill}>
                        <Text style={styles.variantText}>
                          +{model.variants.length - 3}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <Text style={styles.arrowIcon}>→</Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>💡 Search Tips</Text>
          <Text style={styles.infoText}>
            • Search by model name like "iPhone 14" or "Galaxy S23"{"\n"}
            • Use brand filters for quick navigation{"\n"}
            • All compatible parts will be shown for selected model
          </Text>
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
  searchSection: {
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    gap: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  brandsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  brandPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  brandPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  brandPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  brandPillTextActive: {
    color: COLORS.onPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  modelsList: {
    gap: 12,
  },
  modelCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  modelIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  modelIcon: {
    fontSize: 24,
  },
  modelContent: {
    flex: 1,
    gap: 4,
  },
  modelBrand: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  modelName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  modelMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  modelVariants: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  modelDot: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  modelParts: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  variantsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  variantPill: {
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  variantText: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  arrowIcon: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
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
});
