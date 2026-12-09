import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { useKeyboardVisible } from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

export interface SearchFilters {
  query?: string;
  priceMin?: number;
  priceMax?: number;
  brands: string[];
  categories: string[];
  grades: string[];
  inStockOnly: boolean;
  sortBy: "relevance" | "price-low" | "price-high" | "newest";
}

interface SearchFiltersScreenProps {
  initialQuery?: string;
  initialFilters?: Partial<SearchFilters>;
  onBack: () => void;
  onApplyFilters: (filters: SearchFilters) => void;
  onResetFilters: () => void;
}

const TRENDING_MODELS = [
  "Galaxy S23 Ultra",
  "iPhone 15 Pro",
  "OnePlus 11R",
  "Redmi Note 13",
];

const BRANDS = ["Samsung", "Apple", "OnePlus", "Xiaomi", "Vivo", "Realme"];

const CATEGORIES = [
  "Displays & Touch",
  "Batteries",
  "Charging Ports",
  "Back Glass",
  "Camera Modules",
];

const QUALITY_GRADES = [
  "OEM Service Pack",
  "Aftermarket OLED",
  "Pulled Original",
];

export function SearchFiltersScreen({
  initialQuery = "",
  initialFilters,
  onBack,
  onApplyFilters,
  onResetFilters,
}: SearchFiltersScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const [query, setQuery] = useState(initialFilters?.query ?? initialQuery);
  const [priceMin, setPriceMin] = useState(
    initialFilters?.priceMin?.toString() || ""
  );
  const [priceMax, setPriceMax] = useState(
    initialFilters?.priceMax?.toString() || ""
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    initialFilters?.brands || []
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialFilters?.categories || []
  );
  const [selectedGrades, setSelectedGrades] = useState<string[]>(
    initialFilters?.grades || []
  );
  const [inStockOnly, setInStockOnly] = useState(
    initialFilters?.inStockOnly ?? false
  );
  const [sortBy, setSortBy] = useState<SearchFilters["sortBy"]>(
    initialFilters?.sortBy || "relevance"
  );

  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setList(
      list.includes(value) ? list.filter((i) => i !== value) : [...list, value]
    );
  };

  const applyPricePreset = (min?: number, max?: number) => {
    setPriceMin(min !== undefined ? String(min) : "");
    setPriceMax(max !== undefined ? String(max) : "");
  };

  const handleApply = () => {
    onApplyFilters({
      query: query.trim() || undefined,
      priceMin: priceMin ? parseInt(priceMin, 10) : undefined,
      priceMax: priceMax ? parseInt(priceMax, 10) : undefined,
      brands: selectedBrands,
      categories: selectedCategories,
      grades: selectedGrades,
      inStockOnly,
      sortBy,
    });
  };

  const handleReset = () => {
    setQuery("");
    setPriceMin("");
    setPriceMax("");
    setSelectedBrands([]);
    setSelectedCategories([]);
    setSelectedGrades([]);
    setInStockOnly(false);
    setSortBy("relevance");
    onResetFilters();
  };

  const activeFiltersCount =
    (priceMin || priceMax ? 1 : 0) +
    selectedBrands.length +
    selectedCategories.length +
    selectedGrades.length +
    (inStockOnly ? 1 : 0) +
    (sortBy !== "relevance" ? 1 : 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Sticky Search Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Back to Home"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.searchWrap}>
          <FontAwesome5 name="search" size={14} color={COLORS.onSurfaceVariant} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search model, part, or SKU..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            returnKeyType="search"
            onSubmitEditing={handleApply}
            style={styles.searchInput}
          />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {/* Trending Models */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Trending Models</Text>
              <Pressable onPress={() => setQuery("")}>
                <Text style={styles.clearLink}>Clear</Text>
              </Pressable>
            </View>
            <View style={styles.chipWrap}>
              {TRENDING_MODELS.map((model) => {
                const active =
                  query.trim().toLowerCase() === model.toLowerCase();
                return (
                  <Pressable
                    key={model}
                    onPress={() => setQuery(model)}
                    style={[styles.pillChip, active && styles.pillChipActive]}
                  >
                    <Text
                      style={[
                        styles.pillChipText,
                        active && styles.pillChipTextActive,
                      ]}
                    >
                      {model}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Device Brand */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Device Brand</Text>
            <View style={styles.brandGrid}>
              {BRANDS.map((brand) => {
                const selected = selectedBrands.includes(brand);
                return (
                  <Pressable
                    key={brand}
                    onPress={() =>
                      toggleItem(selectedBrands, setSelectedBrands, brand)
                    }
                    style={[
                      styles.brandChip,
                      selected && styles.brandChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.brandChipText,
                        selected && styles.brandChipTextActive,
                      ]}
                    >
                      {brand}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Part Category */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Part Category</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((category) => {
                const selected = selectedCategories.includes(category);
                return (
                  <Pressable
                    key={category}
                    onPress={() =>
                      toggleItem(
                        selectedCategories,
                        setSelectedCategories,
                        category
                      )
                    }
                    style={[styles.pillChip, selected && styles.pillChipActive]}
                  >
                    <Text
                      style={[
                        styles.pillChipText,
                        selected && styles.pillChipTextActive,
                      ]}
                    >
                      {category}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Quality Grade */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Quality Grade</Text>
            <View style={styles.gradeStack}>
              {QUALITY_GRADES.map((grade) => {
                const selected = selectedGrades.includes(grade);
                return (
                  <Pressable
                    key={grade}
                    onPress={() =>
                      toggleItem(selectedGrades, setSelectedGrades, grade)
                    }
                    style={[
                      styles.gradeRow,
                      selected && styles.gradeRowActive,
                    ]}
                  >
                    <View style={styles.gradeLeft}>
                      <View
                        style={[
                          styles.checkbox,
                          selected && styles.checkboxActive,
                        ]}
                      >
                        {selected ? (
                          <Text style={styles.checkGlyph}>âœ“</Text>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.gradeTitle,
                          selected && styles.gradeTitleActive,
                        ]}
                      >
                        {grade}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Availability & Price */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Availability &amp; Price</Text>
            <View style={styles.chipWrap}>
              <Pressable
                onPress={() => applyPricePreset(undefined, 1500)}
                style={[
                  styles.pillChip,
                  priceMin === "" && priceMax === "1500" && styles.pillChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.pillChipText,
                    priceMin === "" &&
                      priceMax === "1500" &&
                      styles.pillChipTextActive,
                  ]}
                >
                  Under â‚¹1,500
                </Text>
              </Pressable>
              <Pressable
                onPress={() => applyPricePreset(1500, 10000)}
                style={[
                  styles.pillChip,
                  priceMin === "1500" &&
                    priceMax === "10000" &&
                    styles.pillChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.pillChipText,
                    priceMin === "1500" &&
                      priceMax === "10000" &&
                      styles.pillChipTextActive,
                  ]}
                >
                  â‚¹1,500 â€“ â‚¹10,000
                </Text>
              </Pressable>
              <Pressable
                onPress={() => applyPricePreset(10000, undefined)}
                style={[
                  styles.pillChip,
                  priceMin === "10000" &&
                    priceMax === "" &&
                    styles.pillChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.pillChipText,
                    priceMin === "10000" &&
                      priceMax === "" &&
                      styles.pillChipTextActive,
                  ]}
                >
                  â‚¹10,000+
                </Text>
              </Pressable>
            </View>

            <View style={styles.priceInputRow}>
              <TextInput
                value={priceMin}
                onChangeText={(t) => setPriceMin(t.replace(/\D/g, ""))}
                placeholder="Min â‚¹"
                placeholderTextColor={COLORS.onSurfaceVariant}
                keyboardType="number-pad"
                style={styles.priceInput}
              />
              <Text style={styles.priceDash}>â€“</Text>
              <TextInput
                value={priceMax}
                onChangeText={(t) => setPriceMax(t.replace(/\D/g, ""))}
                placeholder="Max â‚¹"
                placeholderTextColor={COLORS.onSurfaceVariant}
                keyboardType="number-pad"
                style={styles.priceInput}
              />
            </View>

            <Pressable
              onPress={() => setInStockOnly((v) => !v)}
              style={styles.stockRow}
            >
              <Text style={styles.stockLabel}>
                In Stock &amp; Same-Day Dispatch
              </Text>
              <View
                style={[styles.checkbox, inStockOnly && styles.checkboxActive]}
              >
                {inStockOnly ? <Text style={styles.checkGlyph}>âœ“</Text> : null}
              </View>
            </Pressable>
          </View>
        </ScrollView>

        {!keyboardVisible ? (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
            ]}
          >
            <Pressable onPress={handleReset} style={styles.resetBtn}>
              <Text style={styles.resetBtnText}>
                Reset ({activeFiltersCount})
              </Text>
            </Pressable>
            <Pressable onPress={handleApply} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>Show Matching Parts</Text>
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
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
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.onSurface },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 28 },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  clearLink: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pillChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  pillChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillChipText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
  pillChipTextActive: { color: COLORS.onPrimary },
  brandGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  brandChip: {
    width: "31%",
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
  },
  brandChipActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  brandChipText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
  brandChipTextActive: { color: COLORS.onPrimaryContainer },
  gradeStack: { gap: 8 },
  gradeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  gradeRowActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  gradeLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkGlyph: { fontSize: 11, fontWeight: "700", color: COLORS.onPrimary },
  gradeTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  gradeTitleActive: { color: COLORS.onPrimaryContainer },
  priceInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  priceInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 10,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  priceDash: { fontSize: 14, color: COLORS.onSurfaceVariant },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  stockLabel: { fontSize: 13, color: COLORS.onSurface },
  bottomBar: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  resetBtn: {
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  applyBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },
});
