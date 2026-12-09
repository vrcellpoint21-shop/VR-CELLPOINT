import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";

export interface CategoryListSubcategory {
  id: string;
  name: string;
  imageUrl?: string | null;
  isCategoryNode: boolean;
}

export interface CategoryListItem {
  id: string;
  name: string;
  imageUrl?: string | null;
  subcategories: CategoryListSubcategory[];
}

interface CategoriesScreenProps {
  onBack: () => void;
  onSelectCategory: (category: { id: string; name: string }) => void;
  cartCount?: number;
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
}

const CARD_TINTS = [
  COLORS.surfaceContainerLow,
  COLORS.surfaceContainer,
];

export function CategoriesScreen({
  onBack,
  onSelectCategory,
  cartCount = 0,
  onOpenSearch,
  onOpenCart,
  onOpenWishlist,
}: CategoriesScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - 32 - 20) / 3);
  const [categories, setCategories] = useState<CategoryListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCategories = async (
    isRefresh = false,
    signal?: AbortSignal
  ) => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const controller = new AbortController();
    const abortFromParent = () => controller.abort();
    signal?.addEventListener("abort", abortFromParent);
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(`${apiBase}/api/mobile/categories`, {
        signal: controller.signal,
      });
      if (!res.ok) return;
      const json = (await res.json()) as { categories?: CategoryListItem[] };
      if (Array.isArray(json.categories)) {
        setCategories(json.categories);
      }
    } catch {
      // Keep existing categories on transient errors
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", abortFromParent);
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadCategories(false, controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top App Bar */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>All Categories</Text>
        <View style={styles.headerActions}>
          {onOpenSearch ? (
            <Pressable
              onPress={onOpenSearch}
              style={styles.headerIconBtn}
              accessibilityLabel="Search"
            >
              <FontAwesome5 name="search" size={17} color={COLORS.onSurface} />
            </Pressable>
          ) : null}
          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Cart"
            >
              <FontAwesome5 name="shopping-cart" size={17} color={COLORS.onSurface} />
              {cartCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          {onOpenWishlist ? (
            <Pressable
              onPress={onOpenWishlist}
              style={styles.headerIconBtn}
              accessibilityLabel="Wishlist"
            >
              <FontAwesome5 name="heart" size={17} color={COLORS.onSurface} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCategories(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Hero Banner */}
        <View style={styles.heroBanner}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextCol}>
              <Text style={styles.heroTitle}>Mobile Spare Parts</Text>
              <Text style={styles.heroSubtitle}>Original &amp; High Quality Parts</Text>
            </View>
            <View style={styles.heroGraphic}>
              <FontAwesome5 name="mobile-alt" size={34} color={COLORS.primary} />
            </View>
          </View>
          <View style={styles.heroTrustBar}>
            <View style={styles.trustItem}>
              <FontAwesome5 name="shield-alt" size={11} color={COLORS.primary} />
              <Text style={styles.trustText}>Best Quality</Text>
            </View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}>
              <FontAwesome5 name="truck" size={11} color={COLORS.primary} />
              <Text style={styles.trustText}>Fast Delivery</Text>
            </View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}>
              <FontAwesome5 name="headset" size={11} color={COLORS.primary} />
              <Text style={styles.trustText}>Support</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading categories...</Text>
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No categories found</Text>
            <Text style={styles.emptySub}>
              Add active categories in the Admin Panel.
            </Text>
          </View>
        ) : (
          <>
            {/* Shop by Categories 3-Column Grid */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleGroup}>
                  <View style={styles.accentBar} />
                  <Text style={styles.sectionTitle}>Shop by Categories</Text>
                </View>
                <Pressable
                  onPress={() => onSelectCategory({ id: "", name: "All Parts" })}
                >
                  <Text style={styles.viewAllLink}>View All ⬺</Text>
                </Pressable>
              </View>

              <View style={styles.cardsGrid}>
                {categories.map((cat, idx) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => onSelectCategory({ id: cat.id, name: cat.name })}
                    style={[
                      styles.categoryCard,
                      {
                        width: cardWidth,
                        backgroundColor: CARD_TINTS[idx % CARD_TINTS.length],
                      },
                    ]}
                  >
                    <View style={styles.categoryImageBox}>
                      {cat.imageUrl ? (
                        <Image
                          source={{ uri: cat.imageUrl }}
                          style={styles.categoryImage}
                          resizeMode="contain"
                          accessibilityLabel={`${cat.name} image`}
                        />
                      ) : (
                        <Text style={styles.categoryInitial}>
                          {cat.name.slice(0, 1).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}

                {/* All Spare Parts Tile */}
                <Pressable
                  onPress={() => onSelectCategory({ id: "", name: "All Parts" })}
                  style={[
                    styles.categoryCard,
                    { width: cardWidth, backgroundColor: COLORS.surfaceContainer },
                  ]}
                >
                  <View style={styles.categoryImageBox}>
                    <FontAwesome5 name="layer-group" size={34} color={COLORS.primary} />
                  </View>
                  <Text style={styles.categoryName} numberOfLines={2}>
                    All Spare Parts
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Subcategories Horizontal Strip */}
            {categories
              .filter((cat) => cat.subcategories.length > 0)
              .map((cat) => (
                <View key={`subs-${cat.id}`} style={styles.sectionBlock}>
                  <View style={styles.sectionHeaderRow}>
                    <View style={styles.sectionTitleGroup}>
                      <View style={styles.accentBar} />
                      <Text style={styles.sectionTitle}>
                        {cat.name} Subcategories
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => onSelectCategory({ id: cat.id, name: cat.name })}
                    >
                      <Text style={styles.viewAllLink}>View All ⬺</Text>
                    </Pressable>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.subRow}
                  >
                    {cat.subcategories.map((sub) => (
                      <Pressable
                        key={sub.id}
                        onPress={() =>
                          onSelectCategory({
                            id: sub.isCategoryNode ? sub.id : cat.id,
                            name: sub.name,
                          })
                        }
                        style={styles.subCard}
                      >
                        <View style={styles.subImgBox}>
                          {sub.imageUrl ? (
                            <Image
                              source={{ uri: sub.imageUrl }}
                              style={styles.subImg}
                              resizeMode="contain"
                              accessibilityLabel={`${sub.name} image`}
                            />
                          ) : (
                            <Text style={styles.subInitial}>
                              {sub.name.slice(0, 1).toUpperCase()}
                            </Text>
                          )}
                        </View>
                        <Text style={styles.subName} numberOfLines={2}>
                          {sub.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    gap: 18,
  },
  heroBanner: {
    borderRadius: 16,
    backgroundColor: COLORS.surfaceContainer,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.secondaryContainer,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroTextCol: { flex: 1, gap: 2 },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  heroSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#334155",
  },
  heroGraphic: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTrustBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  trustText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1E293B",
  },
  trustDivider: {
    width: 1,
    height: 12,
    backgroundColor: "#CBD5E1",
  },
  sectionBlock: { gap: 12 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  accentBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryCard: {
    borderRadius: 14,
    padding: 7,
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 132,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 6,
  },
  categoryImageBox: {
    width: "100%",
    height: 88,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  categoryImage: {
    width: "96%",
    height: "96%",
  },
  categoryInitial: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.primary,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  subRow: {
    gap: 10,
    paddingRight: 8,
  },
  subCard: {
    width: 158,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 12,
    padding: 8,
  },
  subImgBox: {
    width: 58,
    height: 58,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  subImg: {
    width: "95%",
    height: "95%",
  },
  subInitial: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.primary,
  },
  subName: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptyCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptySub: { fontSize: 12, color: COLORS.onSurfaceVariant, textAlign: "center" },
});
