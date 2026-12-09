import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType } from "../../auth/services/auth";
import { COLORS } from "../../../shared/theme/colors";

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
  imageUrl?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  badgeText?: string;
  qualityGrade?: string;
  warrantyText?: string;
  deliveryText?: string;
  offerText?: string;
  rating?: string;
  reviewCount?: string;
}

interface SearchResultsScreenProps {
  query: string;
  results: Product[];
  customerType: CustomerType;
  loading?: boolean;
  totalResults?: number;
  cartCount?: number;
  wishlistedIds?: string[];
  onBack: () => void;
  onOpenCart?: () => void;
  onToggleWishlist?: (product: Product) => void;
  onProductPress: (product: Product) => void;
  onSearchChange: (query: string) => void;
  onOpenFilters?: () => void;
}

export function SearchResultsScreen({
  query: initialQuery,
  results,
  customerType,
  loading = false,
  cartCount = 0,
  wishlistedIds = [],
  onBack,
  onOpenCart,
  onToggleWishlist,
  onProductPress,
  onSearchChange,
  onOpenFilters,
}: SearchResultsScreenProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [onlyDiscounts, setOnlyDiscounts] = useState(false);
  const [onlyBestsellers, setOnlyBestsellers] = useState(false);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  const getApplicablePrice = (product: Product) => {
    if (customerType === "APPROVED_B2B") {
      return product.wholesalePrice;
    }
    return product.retailPrice;
  };

  const formatINR = (amount: number) => `â‚¹${amount.toLocaleString("en-IN")}`;

  const handleSearch = () => {
    if (searchQuery.trim()) {
      onSearchChange(searchQuery.trim());
    }
  };

  const displayedResults = useMemo(() => {
    return results.filter((item) => {
      const price = getApplicablePrice(item);
      if (onlyDiscounts && !(item.mrp > price)) {
        return false;
      }
      if (onlyBestsellers && !item.isBestSeller) {
        return false;
      }
      return true;
    });
  }, [results, onlyDiscounts, onlyBestsellers, customerType]);

  const renderProductRow = ({ item }: { item: Product }) => {
    const applicablePrice = getApplicablePrice(item);
    const hasDiscount = item.mrp > applicablePrice;
    const discountPct = hasDiscount
      ? Math.round(((item.mrp - applicablePrice) / item.mrp) * 100)
      : 0;
    const isWishlisted = wishlistedIds.includes(item.id);
    const badgeLabel =
      item.badgeText || (item.isBestSeller ? "Bestseller" : "");

    return (
      <Pressable onPress={() => onProductPress(item)} style={styles.cardRow}>
        {/* Left: Product Image + Optional Top Badge */}
        <View style={styles.imageColumn}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
              accessibilityLabel={item.name}
            />
          ) : (
            <View style={styles.imageFallback}>
              <Text style={styles.skuFallbackText}>{item.sku}</Text>
            </View>
          )}
          {badgeLabel ? (
            <View style={styles.topLeftBadge}>
              <Text style={styles.topLeftBadgeText} numberOfLines={1}>
                {badgeLabel}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Right: Flipkart-Style Details */}
        <View style={styles.detailsColumn}>
          <View style={styles.titleRow}>
            <View style={styles.titleWrap}>
              {item.brand ? (
                <Text style={styles.brandSubLabel} numberOfLines={1}>
                  {item.brand}
                </Text>
              ) : null}
              <Text style={styles.productTitle} numberOfLines={2}>
                {item.name}
              </Text>
            </View>
            {onToggleWishlist ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onToggleWishlist(item);
                }}
                hitSlop={8}
                style={styles.heartBtn}
                accessibilityLabel="Toggle wishlist"
              >
                <FontAwesome5
                  name="heart"
                  solid={isWishlisted}
                  size={17}
                  color={isWishlisted ? COLORS.error : "#64748B"}
                />
              </Pressable>
            ) : null}
          </View>

          {/* Rating & Quality / Assured Row */}
          {(item.rating || item.qualityGrade) ? (
            <View style={styles.metaBadgeRow}>
              {item.rating ? (
                <View style={styles.ratingPill}>
                  <Text style={styles.ratingText}>{item.rating}</Text>
                  <FontAwesome5 name="star" solid size={9} color="#15803D" />
                  {item.reviewCount ? (
                    <Text style={styles.reviewCountText}>
                      | {item.reviewCount}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              {item.qualityGrade ? (
                <View style={styles.assuredPill}>
                  <FontAwesome5
                    name="shield-alt"
                    size={10}
                    color={COLORS.primary}
                  />
                  <Text style={styles.assuredText} numberOfLines={1}>
                    {item.qualityGrade}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Discount + MRP + Price Row */}
          <View style={styles.priceRow}>
            {hasDiscount ? (
              <Text style={styles.discountText}>â†“{discountPct}%</Text>
            ) : null}
            {hasDiscount ? (
              <Text style={styles.mrpText}>{formatINR(item.mrp)}</Text>
            ) : null}
            <Text style={styles.priceText}>{formatINR(applicablePrice)}</Text>
          </View>

          {/* Offer / Highlight Pill */}
          {item.offerText ? (
            <View style={styles.offerPill}>
              <Text style={styles.offerPillText} numberOfLines={1}>
                {item.offerText}
              </Text>
            </View>
          ) : null}

          {/* Delivery & Warranty */}
          {item.deliveryText ? (
            <Text style={styles.deliveryText} numberOfLines={1}>
              {item.deliveryText}
            </Text>
          ) : null}
          {item.warrantyText ? (
            <Text style={styles.warrantyText} numberOfLines={1}>
              {item.warrantyText}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Flipkart-Style Top Search Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={18} color="#0F172A" />
        </Pressable>
        <View style={styles.searchBar}>
          <FontAwesome5 name="search" size={14} color="#475569" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search spare parts..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>
        <Pressable
          onPress={() => onOpenCart?.()}
          style={styles.cartBtn}
          accessibilityLabel="Shopping Cart"
        >
          <FontAwesome5 name="shopping-cart" size={18} color="#0F172A" />
          {cartCount > 0 ? (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Filter & Quick Chips Bar */}
      <View style={styles.filterStripWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          {onOpenFilters ? (
            <Pressable onPress={onOpenFilters} style={styles.filterChip}>
              <FontAwesome5 name="sliders-h" size={12} color="#0F172A" />
              <Text style={styles.filterChipText}>Sort &amp; Filter</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => setOnlyDiscounts((v) => !v)}
            style={[
              styles.filterChip,
              onlyDiscounts && styles.filterChipActive,
            ]}
          >
            <FontAwesome5
              name="percentage"
              size={11}
              color={onlyDiscounts ? COLORS.primary : "#3B82F6"}
            />
            <Text
              style={[
                styles.filterChipText,
                onlyDiscounts && styles.filterChipTextActive,
              ]}
            >
              Top Sale Discounts
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setOnlyBestsellers((v) => !v)}
            style={[
              styles.filterChip,
              onlyBestsellers && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                onlyBestsellers && styles.filterChipTextActive,
              ]}
            >
              Bestsellers
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Results List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Searching products...</Text>
        </View>
      ) : displayedResults.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No products found</Text>
          <Text style={styles.emptySub}>
            Try different keywords or clear active filters
          </Text>
          <Pressable onPress={onBack} style={styles.emptyAction}>
            <Text style={styles.emptyActionText}>Modify Search</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={displayedResults}
          renderItem={renderProductRow}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#3B82F6",
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    fontWeight: "500",
    paddingVertical: 0,
  },
  cartBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  cartBadge: {
    position: "absolute",
    top: 1,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  filterStripWrap: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 10,
  },
  filterStrip: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  filterChipActive: {
    backgroundColor: "#EFF6FF",
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#0F172A",
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },
  listContent: {
    paddingBottom: 24,
  },
  cardRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  imageColumn: {
    width: 118,
    height: 140,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  productImage: {
    width: "92%",
    height: "92%",
  },
  imageFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  skuFallbackText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    textAlign: "center",
  },
  topLeftBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    backgroundColor: "#0B57D0",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  topLeftBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  detailsColumn: {
    flex: 1,
    gap: 5,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  brandSubLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  productTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#0F172A",
    lineHeight: 20,
  },
  heartBtn: {
    paddingTop: 2,
  },
  metaBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#15803D",
  },
  reviewCountText: {
    fontSize: 11,
    color: "#475569",
    fontWeight: "600",
  },
  assuredPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EFF6FF",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  assuredText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  discountText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#15803D",
  },
  mrpText: {
    fontSize: 13.5,
    color: "#64748B",
    textDecorationLine: "line-through",
  },
  priceText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  offerPill: {
    alignSelf: "flex-start",
    backgroundColor: "#F3E8FF",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  offerPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#7E22CE",
  },
  deliveryText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0F172A",
  },
  warrantyText: {
    fontSize: 11.5,
    color: "#64748B",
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
});
