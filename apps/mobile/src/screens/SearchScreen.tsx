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

interface SearchScreenProps {
  onSearch: (query: string) => void;
  onSearchBySKU: () => void;
  onSearchByBrand: () => void;
  onSearchByModel: () => void;
  onBack: () => void;
  recentSearches?: string[];
  popularSearches?: string[];
}

const DEFAULT_POPULAR = [
  "iPhone 14 Display",
  "Samsung Battery",
  "Xiaomi Back Panel",
  "OnePlus Charging Port",
  "Display Assembly",
  "Battery Replacement",
];

export function SearchScreen({
  onSearch,
  onSearchBySKU,
  onSearchByBrand,
  onSearchByModel,
  onBack,
  recentSearches = [],
  popularSearches = DEFAULT_POPULAR,
}: SearchScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
    onSearch(query);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search products, SKU, brand..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            autoFocus
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Quick Search Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Search</Text>
          <View style={styles.quickSearchGrid}>
            <Pressable onPress={onSearchBySKU} style={styles.quickSearchCard}>
              <View style={styles.quickSearchIcon}>
                <Text style={styles.quickSearchIconText}>🔖</Text>
              </View>
              <Text style={styles.quickSearchTitle}>Search by SKU</Text>
              <Text style={styles.quickSearchDesc}>Product code</Text>
            </Pressable>

            <Pressable onPress={onSearchByBrand} style={styles.quickSearchCard}>
              <View style={styles.quickSearchIcon}>
                <Text style={styles.quickSearchIconText}>🏷️</Text>
              </View>
              <Text style={styles.quickSearchTitle}>Search by Brand</Text>
              <Text style={styles.quickSearchDesc}>Apple, Samsung...</Text>
            </Pressable>

            <Pressable onPress={onSearchByModel} style={styles.quickSearchCard}>
              <View style={styles.quickSearchIcon}>
                <Text style={styles.quickSearchIconText}>📱</Text>
              </View>
              <Text style={styles.quickSearchTitle}>Search by Model</Text>
              <Text style={styles.quickSearchDesc}>Phone model</Text>
            </Pressable>

            <Pressable style={styles.quickSearchCard}>
              <View style={styles.quickSearchIcon}>
                <Text style={styles.quickSearchIconText}>📷</Text>
              </View>
              <Text style={styles.quickSearchTitle}>Scan Barcode</Text>
              <Text style={styles.quickSearchDesc}>Quick scan</Text>
            </Pressable>
          </View>
        </View>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Searches</Text>
              <Pressable>
                <Text style={styles.clearAllText}>Clear All</Text>
              </Pressable>
            </View>
            <View style={styles.searchItemsList}>
              {recentSearches.map((search, index) => (
                <Pressable
                  key={index}
                  onPress={() => handleQuickSearch(search)}
                  style={styles.searchItem}
                >
                  <Text style={styles.searchItemIcon}>🕐</Text>
                  <Text style={styles.searchItemText}>{search}</Text>
                  <Pressable hitSlop={8}>
                    <Text style={styles.removeIcon}>✕</Text>
                  </Pressable>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Popular Searches */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popular Searches</Text>
          <View style={styles.chipsContainer}>
            {popularSearches.map((search, index) => (
              <Pressable
                key={index}
                onPress={() => handleQuickSearch(search)}
                style={styles.chip}
              >
                <Text style={styles.chipIcon}>🔥</Text>
                <Text style={styles.chipText}>{search}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Search Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 Search Tips</Text>
          <Text style={styles.tipsText}>
            • Use specific keywords like "iPhone 14 display"{"\n"}
            • Search by SKU code for exact matches{"\n"}
            • Include brand name for better results{"\n"}
            • Try model number like "A2884" for compatibility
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
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.primary,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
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
  clearAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
  },
  quickSearchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  quickSearchCard: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  quickSearchIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  quickSearchIconText: {
    fontSize: 24,
  },
  quickSearchTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  quickSearchDesc: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  searchItemsList: {
    gap: 8,
  },
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  searchItemIcon: {
    fontSize: 16,
  },
  searchItemText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  removeIcon: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  chipIcon: {
    fontSize: 14,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  tipsCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  tipsText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
});
