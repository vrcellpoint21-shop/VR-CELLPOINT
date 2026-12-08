import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../lib/safe-area";
import { getApiBaseUrl } from "../lib/api";
import { MobileUser, getTierLabel } from "../lib/auth";
import { useKeyboardVisible } from "../lib/useKeyboardVisible";
import {
  HomePayload,
  HomeProductCard,
  createEmptyHomePayload,
  filterHomeProducts,
  formatINR,
  getApplicablePrice,
} from "../lib/home";
import { COLORS } from "../theme/colors";

type BottomTabKey = "home" | "categories" | "wishlist" | "orders" | "profile";

interface HomeScreenProps {
  user: MobileUser;
  accessToken?: string;
  onLogout: () => void;
  onOpenCart?: () => void;
  onOpenOrders?: () => void;
  onOpenCatalog?: () => void;
  onOpenWishlist?: () => void;
  onOpenProfile?: () => void;
  onSelectProduct?: (product: HomeProductCard) => void;
  cartCountOverride?: number;
  wishlistCountOverride?: number;
}

const BOTTOM_TABS: Array<{ key: BottomTabKey; label: string; glyph: string }> = [
  { key: "home", label: "Home", glyph: "⌂" },
  { key: "categories", label: "Categories", glyph: "⊞" },
  { key: "wishlist", label: "Wishlist", glyph: "♡" },
  { key: "orders", label: "Orders", glyph: "◫" },
  { key: "profile", label: "Profile", glyph: "◉" },
];

export function HomeScreen({
  user,
  accessToken,
  onLogout,
  onOpenCart,
  onOpenOrders,
  onOpenCatalog,
  onOpenWishlist,
  onOpenProfile,
  onSelectProduct,
  cartCountOverride,
  wishlistCountOverride,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [payload, setPayload] = useState<HomePayload>(createEmptyHomePayload);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All Parts");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<BottomTabKey>("home");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const tierInfo = getTierLabel(user.customerType);

  const loadFeed = async (isRefresh = false) => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/mobile/home`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      if (!res.ok) throw new Error("Failed to load home feed");
      const data = (await res.json()) as HomePayload;
      setPayload(data);
      setStatusNotice(null);
    } catch {
      setStatusNotice("Showing offline catalog shell. Connect backend to load live inventory.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadFeed(false);
  }, []);

  const filteredBestSellers = useMemo(() => {
    const byQuery = filterHomeProducts(payload.bestSellers, searchQuery);
    return byQuery.filter((item) => {
      const matchCat =
        selectedCategory === "All Parts" ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchBrand =
        !selectedBrand || item.brand.toLowerCase() === selectedBrand.toLowerCase();
      return matchCat && matchBrand;
    });
  }, [payload.bestSellers, searchQuery, selectedCategory, selectedBrand]);

  const filteredNewArrivals = useMemo(() => {
    const byQuery = filterHomeProducts(payload.newArrivals, searchQuery);
    return byQuery.filter((item) => {
      const matchCat =
        selectedCategory === "All Parts" ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchBrand =
        !selectedBrand || item.brand.toLowerCase() === selectedBrand.toLowerCase();
      return matchCat && matchBrand;
    });
  }, [payload.newArrivals, searchQuery, selectedCategory, selectedBrand]);

  const activeBanner = payload.banners[0] ?? null;

  const renderProductSection = (
    title: string,
    items: HomeProductCard[],
    emptyText: string
  ) => (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionAction}>View All</Text>
      </View>

      {loading ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.emptyText}>Loading spare parts...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No products loaded yet</Text>
          <Text style={styles.emptyText}>{emptyText}</Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {items.map((product) => {
            const applicablePrice = getApplicablePrice(product, user.customerType);
            const inStock = product.stockQty > 0;
            return (
              <Pressable
                key={product.id}
                onPress={() => onSelectProduct?.(product)}
                style={styles.productCard}
              >
                <View style={styles.productImageBox}>
                  {product.imageUrl &&
                  (product.imageUrl.startsWith("http") ||
                    product.imageUrl.startsWith("data:image/")) ? (
                    <Image
                      source={{ uri: product.imageUrl }}
                      style={styles.productImage}
                      resizeMode="cover"
                      accessibilityLabel={product.name}
                    />
                  ) : null}
                  <Text style={styles.skuChip}>{product.sku}</Text>
                </View>
                <Text style={styles.productBrand}>{product.brand}</Text>
                <Text style={styles.productName} numberOfLines={2}>
                  {product.name}
                </Text>
                <Text style={styles.productCompat} numberOfLines={1}>
                  {product.compatibility}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceValue}>{formatINR(applicablePrice)}</Text>
                  <Text
                    style={[
                      styles.stockLabel,
                      inStock ? styles.stockIn : styles.stockOut,
                    ]}
                  >
                    {inStock ? "In Stock" : "Out of Stock"}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Sticky Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandGroup}>
            <View style={styles.headerLogoFrame}>
              <Image
                source={require("../../assets/logo.png")}
                style={styles.headerLogo}
                resizeMode="contain"
                accessibilityLabel="VRShop1 Logo"
              />
            </View>
            <View>
              <Text style={styles.headerBrandTitle}>VRShop1</Text>
              <Text style={styles.headerBrandSub}>Mobile Spare Parts</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <View
              style={[
                styles.tierBadge,
                tierInfo.isWholesale
                  ? styles.tierBadgeWholesale
                  : styles.tierBadgeRetail,
              ]}
            >
              <Text
                style={[
                  styles.tierBadgeText,
                  tierInfo.isWholesale
                    ? styles.tierBadgeTextWholesale
                    : styles.tierBadgeTextRetail,
                ]}
              >
                {tierInfo.label}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (onOpenWishlist) {
                  onOpenWishlist();
                } else {
                  setActiveTab("wishlist");
                }
              }}
              style={styles.iconButton}
              accessibilityLabel="Wishlist"
            >
              <Text style={styles.iconGlyph}>♡</Text>
              {(wishlistCountOverride ?? payload.wishlistCount) > 0 ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {wishlistCountOverride ?? payload.wishlistCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => {
                if (onOpenCart) {
                  onOpenCart();
                } else {
                  setStatusNotice("Cart checkout will connect in the Order module.");
                }
              }}
              style={styles.iconButton}
              accessibilityLabel="Shopping Cart"
            >
              <Text style={styles.iconGlyph}>🛒</Text>
              {(cartCountOverride ?? payload.cartCount) > 0 ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {cartCountOverride ?? payload.cartCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search display, battery, SKU or phone model..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            returnKeyType="search"
            autoCapitalize="none"
            style={styles.searchInput}
            accessibilityLabel="Search mobile spare parts"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setStatusNotice("Barcode/SKU scanner coming soon.")}
              hitSlop={8}
            >
              <Text style={styles.scannerGlyph}>⊞</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadFeed(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {statusNotice ? (
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>{statusNotice}</Text>
            <Pressable onPress={() => setStatusNotice(null)}>
              <Text style={styles.noticeDismiss}>Dismiss</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Category Quick Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {["All Parts", ...payload.categories.map((c) => c.name)].map((category) => {
            const selected = selectedCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[styles.pill, selected && styles.pillActive]}
              >
                <Text style={[styles.pillText, selected && styles.pillTextActive]}>
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Promotional Banner */}
        {activeBanner ? (
          <View style={styles.promoBanner}>
            {activeBanner.imageUrl &&
            (activeBanner.imageUrl.startsWith("http") ||
              activeBanner.imageUrl.startsWith("data:image/")) ? (
              <Image
                source={{ uri: activeBanner.imageUrl }}
                style={styles.promoBannerImage}
                resizeMode="cover"
                accessibilityLabel={activeBanner.title}
              />
            ) : null}
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>{activeBanner.badge}</Text>
            </View>
            <Text style={styles.promoTitle}>{activeBanner.title}</Text>
            <Text style={styles.promoSubtitle}>{activeBanner.subtitle}</Text>
            <View style={styles.promoFooter}>
              <Pressable
                onPress={() => setActiveTab("categories")}
                style={styles.promoCta}
              >
                <Text style={styles.promoCtaText}>{activeBanner.ctaLabel}</Text>
              </Pressable>
              <Text style={styles.signedInText}>
                Signed in as {user.fullName}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Featured Categories 4-Column Grid */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Categories</Text>
          </View>
          {payload.categories.length === 0 ? (
            <Text style={styles.emptyHint}>
              No featured categories in Admin Panel yet.
            </Text>
          ) : (
            <View style={styles.categoryGrid}>
              {payload.categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.name)}
                  style={styles.categoryTile}
                >
                  <View
                    style={[
                      styles.categoryIconBox,
                      { backgroundColor: cat.accentBg },
                    ]}
                  >
                    {cat.imageUrl ? (
                      <Image
                        source={{ uri: cat.imageUrl }}
                        style={styles.categoryTileImage}
                        resizeMode="cover"
                        accessibilityLabel={`${cat.name} category image`}
                      />
                    ) : (
                      <Text style={styles.categoryTileGlyph}>◈</Text>
                    )}
                  </View>
                  <Text style={styles.categoryTileName} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Shop by Mobile Brand */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shop by Mobile Brand</Text>
            {selectedBrand ? (
              <Pressable onPress={() => setSelectedBrand(null)}>
                <Text style={styles.sectionAction}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillsRow}
          >
            {payload.brands.map((brand) => {
              const active = selectedBrand === brand.name;
              return (
                <Pressable
                  key={brand.id}
                  onPress={() =>
                    setSelectedBrand(active ? null : brand.name)
                  }
                  style={[styles.brandChip, active && styles.brandChipActive]}
                >
                  <Text
                    style={[
                      styles.brandChipText,
                      active && styles.brandChipTextActive,
                    ]}
                  >
                    {brand.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {renderProductSection(
          "Best Sellers",
          filteredBestSellers,
          "Best-selling spare parts will appear here once synced with backend catalog."
        )}

        {renderProductSection(
          "New Arrivals",
          filteredNewArrivals,
          "Newly added spare parts will appear here once published from Admin Panel."
        )}

        {renderProductSection(
          "Recently Viewed",
          payload.recentlyViewed,
          "Products you inspect will be tracked here for quick reordering."
        )}
      </ScrollView>

      {/* Fixed 5-Tab Bottom Navigation (hidden while keyboard is open) */}
      {!keyboardVisible ? (
        <View
          style={[
            styles.bottomNav,
            { paddingBottom: getBottomBarPadding(insets.bottom, 8) },
          ]}
        >
          {BOTTOM_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setActiveTab(tab.key);
                  if (tab.key === "categories" && onOpenCatalog) {
                    onOpenCatalog();
                  } else if (tab.key === "wishlist" && onOpenWishlist) {
                    onOpenWishlist();
                  } else if (tab.key === "orders" && onOpenOrders) {
                    onOpenOrders();
                  } else if (tab.key === "profile") {
                    if (onOpenProfile) {
                      onOpenProfile();
                    } else {
                      onLogout();
                    }
                  }
                }}
                style={styles.bottomTab}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[
                    styles.bottomTabGlyph,
                    isActive && styles.bottomTabGlyphActive,
                  ]}
                >
                  {tab.glyph}
                </Text>
                <Text
                  style={[
                    styles.bottomTabLabel,
                    isActive && styles.bottomTabLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  brandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerLogoFrame: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  headerLogo: {
    width: 28,
    height: 28,
  },
  headerBrandTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.onSurface,
    letterSpacing: 0.4,
  },
  headerBrandSub: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tierBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tierBadgeRetail: {
    backgroundColor: COLORS.primaryContainer,
  },
  tierBadgeWholesale: {
    backgroundColor: COLORS.successContainer,
  },
  tierBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  tierBadgeTextRetail: {
    color: COLORS.onPrimaryContainer,
  },
  tierBadgeTextWholesale: {
    color: COLORS.onSuccessContainer,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconGlyph: {
    fontSize: 16,
    color: COLORS.onSurface,
  },
  countBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countBadgeText: {
    color: COLORS.onPrimary,
    fontSize: 10,
    fontWeight: "700",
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
    fontSize: 13,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  scannerGlyph: {
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 14,
    paddingBottom: 28,
    gap: 18,
  },
  noticeBanner: {
    marginHorizontal: 16,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  noticeDismiss: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  pillsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  pillTextActive: {
    color: COLORS.onPrimary,
  },
  promoBanner: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 18,
    backgroundColor: COLORS.primary,
    overflow: "hidden",
  },
  promoBannerImage: {
    width: "100%",
    height: 112,
    borderRadius: 12,
    marginBottom: 12,
  },
  promoBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginBottom: 10,
  },
  promoBadgeText: {
    color: COLORS.onPrimary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  promoTitle: {
    color: COLORS.onPrimary,
    fontSize: 19,
    fontWeight: "800",
  },
  promoSubtitle: {
    marginTop: 4,
    color: COLORS.primaryContainer,
    fontSize: 13,
    lineHeight: 18,
  },
  promoFooter: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  promoCta: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  promoCtaText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  signedInText: {
    color: COLORS.primaryContainer,
    fontSize: 11,
    fontWeight: "600",
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  categoryGrid: {
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  categoryTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  categoryIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  categoryTileGlyph: {
    fontSize: 16,
    color: COLORS.onPrimaryContainer,
  },
  categoryTileImage: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  categoryTileName: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  brandChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  brandChipActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  brandChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  brandChipTextActive: {
    color: COLORS.onPrimaryContainer,
  },
  emptyCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 17,
  },
  horizontalList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  productCard: {
    width: 158,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  productImageBox: {
    height: 92,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    padding: 8,
    marginBottom: 8,
    overflow: "hidden",
    position: "relative",
  },
  productImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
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
  productBrand: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  productName: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    minHeight: 34,
  },
  productCompat: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  priceRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceValue: {
    fontSize: 14,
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
  emptyHint: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    paddingVertical: 8,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  bottomTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  bottomTabGlyph: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
  },
  bottomTabGlyphActive: {
    color: COLORS.primary,
  },
  bottomTabLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  bottomTabLabelActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
});
