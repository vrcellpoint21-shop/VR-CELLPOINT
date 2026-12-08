import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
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

interface ProductListingScreenProps {
  title?: string;
  products: Product[];
  customerType: CustomerType;
  loading?: boolean;
  onBack: () => void;
  onProductPress: (product: Product) => void;
  onOpenFilters?: () => void;
}

export function ProductListingScreen({
  title = "All Products",
  products,
  customerType,
  loading = false,
  onBack,
  onProductPress,
  onOpenFilters,
}: ProductListingScreenProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const getApplicablePrice = (product: Product) => {
    if (customerType === "APPROVED_B2B") {
      return product.wholesalePrice;
    }
    return product.retailPrice;
  };

  const formatINR = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

  const renderGridItem = ({ item }: { item: Product }) => {
    const applicablePrice = getApplicablePrice(item);
    const inStock = item.stockQty > 0;

    return (
      <Pressable
        onPress={() => onProductPress(item)}
        style={styles.gridCard}
      >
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
          <Text
            style={[
              styles.stockLabel,
              inStock ? styles.stockIn : styles.stockOut,
            ]}
          >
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
      <Pressable
        onPress={() => onProductPress(item)}
        style={styles.listCard}
      >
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
            <Text
              style={[
                styles.stockLabel,
                inStock ? styles.stockIn : styles.stockOut,
              ]}
            >
              {inStock ? "In Stock" : "Out of Stock"}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSub}>{products.length} products</Text>
        </View>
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

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>No products found</Text>
          <Text style={styles.emptySub}>
            Try adjusting your filters or search criteria
          </Text>
        </View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={products}
          renderItem={viewMode === "grid" ? renderGridItem : renderListItem}
          keyExtractor={(item) => item.id}
          key={viewMode} // Force re-render on view mode change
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
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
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
