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

interface SearchFilters {
  priceMin?: number;
  priceMax?: number;
  brands: string[];
  categories: string[];
  inStockOnly: boolean;
  sortBy: "relevance" | "price-low" | "price-high" | "newest";
}

interface SearchFiltersScreenProps {
  initialFilters?: SearchFilters;
  onBack: () => void;
  onApplyFilters: (filters: SearchFilters) => void;
  onResetFilters: () => void;
}

const BRANDS = [
  "Apple", "Samsung", "Xiaomi", "Oppo", "Vivo", "Realme", 
  "OnePlus", "Motorola", "Nokia", "Google"
];

const CATEGORIES = [
  "Displays", "Batteries", "Charging Ports", "Back Panels",
  "Cameras", "Speakers", "Microphones", "Flex Cables"
];

export function SearchFiltersScreen({
  initialFilters,
  onBack,
  onApplyFilters,
  onResetFilters,
}: SearchFiltersScreenProps) {
  const [priceMin, setPriceMin] = useState(initialFilters?.priceMin?.toString() || "");
  const [priceMax, setPriceMax] = useState(initialFilters?.priceMax?.toString() || "");
  const [selectedBrands, setSelectedBrands] = useState<string[]>(initialFilters?.brands || []);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialFilters?.categories || []
  );
  const [inStockOnly, setInStockOnly] = useState(initialFilters?.inStockOnly || false);
  const [sortBy, setSortBy] = useState<SearchFilters["sortBy"]>(
    initialFilters?.sortBy || "relevance"
  );

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const handleApply = () => {
    const filters: SearchFilters = {
      priceMin: priceMin ? parseInt(priceMin, 10) : undefined,
      priceMax: priceMax ? parseInt(priceMax, 10) : undefined,
      brands: selectedBrands,
      categories: selectedCategories,
      inStockOnly,
      sortBy,
    };
    onApplyFilters(filters);
  };

  const handleReset = () => {
    setPriceMin("");
    setPriceMax("");
    setSelectedBrands([]);
    setSelectedCategories([]);
    setInStockOnly(false);
    setSortBy("relevance");
    onResetFilters();
  };

  const activeFiltersCount =
    (priceMin || priceMax ? 1 : 0) +
    selectedBrands.length +
    selectedCategories.length +
    (inStockOnly ? 1 : 0) +
    (sortBy !== "relevance" ? 1 : 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Filters & Sort</Text>
        {activeFiltersCount > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{activeFiltersCount}</Text>
          </View>
        )}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Sort By */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sort By</Text>
          <View style={styles.optionsGrid}>
            {[
              { value: "relevance", label: "Relevance" },
              { value: "price-low", label: "Price: Low to High" },
              { value: "price-high", label: "Price: High to Low" },
              { value: "newest", label: "Newest First" },
            ].map((option) => {
              const selected = sortBy === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setSortBy(option.value as SearchFilters["sortBy"])}
                  style={[styles.optionChip, selected && styles.optionChipSelected]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      selected && styles.optionChipTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.divider} />

        {/* Price Range */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price Range</Text>
          <View style={styles.priceRow}>
            <View style={styles.priceField}>
              <Text style={styles.fieldLabel}>Min Price</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  value={priceMin}
                  onChangeText={(text) => setPriceMin(text.replace(/[^0-9]/g, ""))}
                  placeholder="0"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  style={styles.input}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <View style={styles.priceField}>
              <Text style={styles.fieldLabel}>Max Price</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  value={priceMax}
                  onChangeText={(text) => setPriceMax(text.replace(/[^0-9]/g, ""))}
                  placeholder="Any"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  style={styles.input}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Availability */}
        <View style={styles.section}>
          <Pressable
            onPress={() => setInStockOnly(!inStockOnly)}
            style={styles.checkboxRow}
          >
            <View style={[styles.checkbox, inStockOnly && styles.checkboxChecked]}>
              {inStockOnly && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>In Stock Only</Text>
          </Pressable>
        </View>

        <View style={styles.divider} />

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Categories {selectedCategories.length > 0 && `(${selectedCategories.length})`}
          </Text>
          <View style={styles.optionsGrid}>
            {CATEGORIES.map((category) => {
              const selected = selectedCategories.includes(category);
              return (
                <Pressable
                  key={category}
                  onPress={() => toggleCategory(category)}
                  style={[styles.optionChip, selected && styles.optionChipSelected]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      selected && styles.optionChipTextSelected,
                    ]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.divider} />

        {/* Brands */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Brands {selectedBrands.length > 0 && `(${selectedBrands.length})`}
          </Text>
          <View style={styles.optionsGrid}>
            {BRANDS.map((brand) => {
              const selected = selectedBrands.includes(brand);
              return (
                <Pressable
                  key={brand}
                  onPress={() => toggleBrand(brand)}
                  style={[styles.optionChip, selected && styles.optionChipSelected]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      selected && styles.optionChipTextSelected,
                    ]}
                  >
                    {brand}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Actions */}
      <View style={styles.footer}>
        <Pressable onPress={handleReset} style={styles.resetButton}>
          <Text style={styles.resetButtonText}>Reset All</Text>
        </Pressable>
        <Pressable onPress={handleApply} style={styles.applyButton}>
          <Text style={styles.applyButtonText}>
            Apply Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </Text>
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
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  countBadgeText: {
    color: COLORS.onPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  optionChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  optionChipTextSelected: {
    color: COLORS.onPrimary,
  },
  priceRow: {
    flexDirection: "row",
    gap: 12,
  },
  priceField: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
  },
  currencyPrefix: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.onSurface,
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
  footer: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  resetButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
  applyButton: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
