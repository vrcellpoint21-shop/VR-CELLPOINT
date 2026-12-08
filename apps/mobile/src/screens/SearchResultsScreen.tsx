import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";
import { CustomerType } from "../lib/auth";

interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  compatibility: string;
  mrp: number;
  retailPrice: number;
  wholesalePrice: number;
  stockQty: number;
}

interface SearchResultsScreenProps {
  query: string;
  results: Product[];
  customerType: CustomerType;
  loading?: boolean;
  totalResults?: number;
  onBack: () => void;
  onProductPress: (product: Product) => void;
  onSearchChange: (query: string) => void;
  onOpenFilters?: () => void;
}

export function SearchResultsScreen({
  query: initialQuery,
  results,
  customerType,
  loading = false,
  totalResults,
  onBack,
  onProductPress,
  onSearchChange,
  onOpenFilters,
}: SearchResultsScreenProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const getApplicablePrice = (product: Product) => {
    if (customerType === "APPROVED_B2B") {
      return product.wholesalePrice;
    }
    return product.retailPrice;
  };

  const formatINR = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onSearchChange(searchQuery.trim());
    }
  };

  const renderGridItem = ({ item }: { item: Product }) => {
    const applicablePrice = getApplicablePrice(item);
    const inStock = item.stockQty > 0;

    return (
      <Pressable onPress={() => onProductPress(item)} style={styles.gridCard}>
        <View style={styles.gridImageBox}>
          <Text style={styles.skuChip}>{item.sku}</Text>
        </View>
        <Text style={styles.gridBrand}>{item.brand}</Text>
        <Text style={styles.gridName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.gridCompat} numberOfLines={1}>
          {item.compatibility}
        </Text>
        <View style={styles.gridFooter}>
          <Text style={styles.gridPrice}>{formatINR(applicablePrice)}</Text>
          <Text style={[styles.stockLabel, inStock ? styles.stockIn : styles.stockOut]}>
            {inStock ? "In Stock" : "Out"}
          </Text>
        </View>
      </Pressable>
    );
  };

  const renderListItem = ({ item }: { item: Product }) => {
    const applicablePrice = getApplicablePrice(item);
    const inStock = item.stockQty > 0;

    return (
      <Pressable onPress={() => onProductPress(item)} style={styles.listCard}>
        <View style={styles.listImageBox}>
          <Text style={styles.skuChipSmall}>{item.sku}</Text>
        </View>
        <View style={styles.listContent}>
          <Text style={styles.listBrand}>{item.brand}</Text>
          <Text style={styles.listName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.listCompat} numberOfLines={1}>
            {item.compatibility}
          </Text>
          <View style={styles.listFooter}>
            <Text style={styles.listPrice}>{formatINR(applicablePrice)}</Text>
            <Text style={[styles.stockLabel, inStock ? styles.stockIn : styles.stockOut]}>
              {inStock ? "In Stock" : "Out of Stock"}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Header with Search */}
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
            placeholder="Search products..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Results Info Bar */}
      <View style={styles.infoBar}>
        <Text style={styles.resultsText}>
          {loading
            ? "Searching..."
            : totalResults
            ? `${totalResults} results for "${initialQuery}"`
            : `${results.length} results`}
        </Text>
        <View style={styles.infoBarActions}>
          <Pressable
            onPress={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            style={styles.iconButton}
          >
            <Text style={styles.iconGlyph}>{viewMode === "grid" ? "☰" : "⊞"}</Text>
          </Pressable>
          {onOpenFilters && (
            <Pressable onPress={onOpenFilters} style={styles.iconButton}>
              <Text style={styles.iconGlyph}>⚙</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Results List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Searching products...</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>No products found</Text>
          <Text style={styles.emptySub}>
            Try different keywords or check the spelling
          </Text>
          <Pressable onPress={onBack} style={styles.emptyAction}>
            <Text style={styles.emptyActionText}>Modify Search</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={results}
          renderItem={viewMode === "grid" ? renderGridItem : renderListItem}
          keyExtractor={(item) => item.id}
          key={viewMode}
          numColumns={viewMode === "grid" ? 2 : 1}
          contentContainerStyle={[
            styles.scrollContentStyle,
            viewMode === "grid" ? styles.gridContent : styles.listViewContent,
          ]}
          columnWrapperStyle={viewMode === "grid" ? styles.columnWrapper : undefined}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  infoBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  resultsText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  infoBarActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlyph: {
    fontSize: 16,
    color: COLORS.onSurface,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 56,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  emptyAction: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  scrollContentStyle: {
    padding: 16,
  },
  gridContent: {
    gap: 12,
  },
  listViewContent: {
    gap: 12,
  },
  columnWrapper: {
    gap: 12,
  },
  // Grid View Styles
  gridCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  gridImageBox: {
    height: 92,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    padding: 8,
    marginBottom: 8,
  },
  skuChip: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  gridBrand: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  gridName: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    minHeight: 34,
  },
  gridCompat: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  gridFooter: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gridPrice: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  // List View Styles
  listCard: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  listImageBox: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    padding: 6,
  },
  skuChipSmall: {
    fontSize: 9,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  listContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  listBrand: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  listName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginTop: 2,
  },
  listCompat: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  listFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  listPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  stockLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
  stockIn: {
    color: COLORS.onSuccessContainer,
  },
  stockOut: {
    color: COLORS.error,
  },
});
