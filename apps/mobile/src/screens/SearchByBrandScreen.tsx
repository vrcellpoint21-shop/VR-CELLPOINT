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

interface Brand {
  id: string;
  name: string;
  productCount: number;
  popular: boolean;
}

interface SearchByBrandScreenProps {
  onSelectBrand: (brandName: string) => void;
  onBack: () => void;
}

const BRANDS: Brand[] = [
  { id: "1", name: "Apple", productCount: 245, popular: true },
  { id: "2", name: "Samsung", productCount: 312, popular: true },
  { id: "3", name: "Xiaomi", productCount: 198, popular: true },
  { id: "4", name: "Oppo", productCount: 156, popular: true },
  { id: "5", name: "Vivo", productCount: 142, popular: true },
  { id: "6", name: "Realme", productCount: 134, popular: true },
  { id: "7", name: "OnePlus", productCount: 89, popular: false },
  { id: "8", name: "Motorola", productCount: 76, popular: false },
  { id: "9", name: "Nokia", productCount: 54, popular: false },
  { id: "10", name: "Google", productCount: 45, popular: false },
  { id: "11", name: "Poco", productCount: 67, popular: false },
  { id: "12", name: "Infinix", productCount: 42, popular: false },
  { id: "13", name: "Tecno", productCount: 38, popular: false },
  { id: "14", name: "Asus", productCount: 31, popular: false },
  { id: "15", name: "LG", productCount: 28, popular: false },
];

export function SearchByBrandScreen({ onSelectBrand, onBack }: SearchByBrandScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBrands = BRANDS.filter((brand) =>
    brand.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const popularBrands = filteredBrands.filter((b) => b.popular);
  const otherBrands = filteredBrands.filter((b) => !b.popular);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Search by Brand</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search brands..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Popular Brands */}
        {popularBrands.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔥 Popular Brands</Text>
            <View style={styles.brandsGrid}>
              {popularBrands.map((brand) => (
                <Pressable
                  key={brand.id}
                  onPress={() => onSelectBrand(brand.name)}
                  style={styles.brandCard}
                >
                  <View style={styles.brandIconBox}>
                    <Text style={styles.brandInitial}>{brand.name[0]}</Text>
                  </View>
                  <Text style={styles.brandName}>{brand.name}</Text>
                  <Text style={styles.brandCount}>{brand.productCount} products</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* All Brands */}
        {otherBrands.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>All Brands</Text>
            <View style={styles.brandsList}>
              {otherBrands.map((brand) => (
                <Pressable
                  key={brand.id}
                  onPress={() => onSelectBrand(brand.name)}
                  style={styles.brandListItem}
                >
                  <View style={styles.brandListLeft}>
                    <View style={styles.brandListIconBox}>
                      <Text style={styles.brandListInitial}>{brand.name[0]}</Text>
                    </View>
                    <View>
                      <Text style={styles.brandListName}>{brand.name}</Text>
                      <Text style={styles.brandListCount}>
                        {brand.productCount} products
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.arrowIcon}>→</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* No Results */}
        {filteredBrands.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🏷️</Text>
            <Text style={styles.emptyTitle}>No brands found</Text>
            <Text style={styles.emptySub}>Try a different search term</Text>
          </View>
        )}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  brandsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  brandCard: {
    width: "31%",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 8,
  },
  brandIconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  brandInitial: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.primary,
  },
  brandName: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  brandCount: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  brandsList: {
    gap: 10,
  },
  brandListItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  brandListLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandListIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  brandListInitial: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.primary,
  },
  brandListName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  brandListCount: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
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
  },
});
