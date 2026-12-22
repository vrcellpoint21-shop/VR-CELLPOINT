import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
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
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType, canViewWholesalePrice } from "../../auth/services/auth";
import { getApiBaseUrl } from "../../../shared/api/client";
import { CatalogSortOption, sortCatalogProducts } from "../services/catalog";
import { openB2BProductWhatsApp } from "../../../shared/utils/whatsapp";
import {
  HomeProductCard,
  filterHomeProducts,
  formatINR,
  getApplicablePrice,
} from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";
import { TYPOGRAPHY } from "../../../shared/theme/typography";
import type { HomeSectionFilterKey } from "../../home/screens/HomeScreen";

interface CatalogScreenProps {
  customerType: CustomerType;
  supportPhone?: string;
  businessName?: string;
  accessToken?: string;
  initialCategory?: string;
  initialCategoryId?: string;
  initialSection?: HomeSectionFilterKey;
  initialSectionTitle?: string;
  cartItems?: Array<{ product: HomeProductCard; quantity: number }>;
  onBack: () => void;
  onSelectProduct: (product: HomeProductCard) => void;
  onAddToCart: (product: HomeProductCard) => void;
  onUpdateCartQty?: (productId: string, nextQty: number) => void;
  onOpenCart?: () => void;
}

export function CatalogScreen({
  customerType,
  supportPhone,
  businessName,
  accessToken,
  initialCategory = "All Parts",
  initialCategoryId,
  initialSection,
  initialSectionTitle,
  cartItems = [],
  onBack,
  onSelectProduct,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
}: CatalogScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - 28 - 10) / 2);
  const [products, setProducts] = useState<HomeProductCard[]>([]);
  const [subcategories, setSubcategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [rootCategoryId, setRootCategoryId] = useState<string | undefined>(initialCategoryId);
  const [categoryId, setCategoryId] = useState<string | undefined>(initialCategoryId);
  const [category, setCategory] = useState(initialCategory);
  const [section, setSection] = useState<HomeSectionFilterKey | undefined>(initialSection);
  const [sortBy, setSortBy] = useState<CatalogSortOption>("newest");

  useEffect(() => {
    setRootCategoryId(initialCategoryId);
    setCategoryId(initialCategoryId);
    setCategory(initialCategory);
    setSection(initialSection);
    if (!initialCategoryId) {
      setSubcategories([]);
    }
  }, [initialCategoryId, initialCategory, initialSection]);

  const loadCatalog = async (
    isRefresh = false,
    activeCatId = categoryId,
    activeSection = section,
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
    setErrorMessage(null);
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 12000);
    const abortListener = () => timeoutController.abort();
    signal?.addEventListener("abort", abortListener);
    try {
      const params = new URLSearchParams();
      if (activeSection) {
        params.set("section", activeSection);
      } else if (activeCatId) {
        params.set("categoryId", activeCatId);
      }
      const qs = params.toString();
      const res = await fetch(
        `${apiBase}/api/mobile/products${qs ? `?${qs}` : ""}`,
        {
          headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : undefined,
          signal: timeoutController.signal,
        }
      );
      const json = (await res.json()) as {
        products?: HomeProductCard[];
        subcategories?: Array<{ id: string; name: string }>;
        error?: string;
      };
      if (timeoutController.signal.aborted) return;
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to load catalog.");
        return;
      }
      setProducts(Array.isArray(json.products) ? json.products : []);
      if (Array.isArray(json.subcategories) && json.subcategories.length > 0) {
        setSubcategories(json.subcategories);
      } else if (!activeCatId) {
        setSubcategories([]);
      }
    } catch {
      if (!timeoutController.signal.aborted) {
        setErrorMessage("Network error while loading catalog.");
      }
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", abortListener);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(false, categoryId, section, controller.signal);
    return () => controller.abort();
  }, [categoryId, section, accessToken]);

  const visibleProducts = useMemo(() => {
    const filtered = filterHomeProducts(products, query).filter(
      (p) =>
        Boolean(section) ||
        Boolean(categoryId) ||
        category === "All Parts" ||
        p.category.toLowerCase() === category.toLowerCase()
    );
    return sortCatalogProducts(filtered, sortBy, customerType);
  }, [products, query, category, categoryId, section, sortBy, customerType]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search Product ID, model, display, battery..."
          placeholderTextColor={COLORS.onSurfaceVariant}
          returnKeyType="search"
          autoCapitalize="none"
          style={styles.searchInput}
        />
      </View>

      {section ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: "#FFFFFF",
            borderBottomWidth: 1,
            borderBottomColor: "#E2E8F0",
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: "700", color: COLORS.onSurface }}>
            {initialSectionTitle ?? "Featured Products"}
          </Text>
          <Text style={{ fontSize: 12, fontWeight: "600", color: COLORS.onSurfaceVariant }}>
            {visibleProducts.length} {visibleProducts.length === 1 ? "Product" : "Products"}
          </Text>
        </View>
      ) : (
        <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pills}
        >
          <Pressable
            onPress={() => {
              setRootCategoryId(undefined);
              setCategoryId(undefined);
              setCategory("All Parts");
              setSubcategories([]);
            }}
            style={[
              styles.pill,
              !categoryId && category === "All Parts" && styles.pillActive,
            ]}
          >
            <Text
              style={[
                styles.pillText,
                !categoryId && category === "All Parts" && styles.pillTextActive,
              ]}
            >
              All Parts
            </Text>
          </Pressable>
          {subcategories.length > 0 && rootCategoryId ? (
            <Pressable
              onPress={() => {
                setCategoryId(rootCategoryId);
                setCategory(initialCategory);
              }}
              style={[
                styles.pill,
                categoryId === rootCategoryId && styles.pillActive,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  categoryId === rootCategoryId && styles.pillTextActive,
                ]}
              >
                All {initialCategory}
              </Text>
            </Pressable>
          ) : null}
          {subcategories.length > 0
            ? subcategories.map((sub) => {
                const active = categoryId === sub.id;
                return (
                  <Pressable
                    key={sub.id}
                    onPress={() => {
                      setCategoryId(sub.id);
                      setCategory(sub.name);
                    }}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        active && styles.pillTextActive,
                      ]}
                    >
                      {sub.name}
                    </Text>
                  </Pressable>
                );
              })
            : Array.from(
                new Set(products.map((p) => p.category).filter(Boolean))
              ).map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text
                      style={[styles.pillText, active && styles.pillTextActive]}
                    >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sortRow}>
          {(
            [
              { key: "newest", label: "Newest" },
              { key: "price_asc", label: "Price ↑" },
              { key: "price_desc", label: "Price ↓" },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.key}
              onPress={() => setSortBy(opt.key)}
              style={[
                styles.sortChip,
                sortBy === opt.key && styles.sortChipActive,
              ]}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === opt.key && styles.sortChipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCatalog(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading spare parts catalog...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Unable to load catalog</Text>
            <Text style={styles.emptySub}>{errorMessage}</Text>
            <Pressable
              onPress={() => void loadCatalog(false)}
              style={{ marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.primary, borderRadius: 8 }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Retry</Text>
            </Pressable>
          </View>
        ) : visibleProducts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No matching spare parts</Text>
            <Text style={styles.emptySub}>
              Products published in the Admin Panel will appear here with category and pricing filters.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {visibleProducts.map((item) => {
              const price = getApplicablePrice(item, customerType);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectProduct(item)}
                  style={[styles.card, { width: cardWidth }]}
                >
                  <View style={styles.imageBox}>
                    {item.imageUrl &&
                    (item.imageUrl.startsWith("http") ||
                      item.imageUrl.startsWith("data:image/")) ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.cardImage}
                        resizeMode="contain"
                        accessibilityLabel={item.name}
                      />
                    ) : (
                      <FontAwesome5 name="microchip" size={24} color={COLORS.outlineVariant} />
                    )}
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.sku} numberOfLines={1}>{item.id}</Text>
                    <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{formatINR(price)}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        {canViewWholesalePrice(customerType) ? (
                          <Pressable
                            onPress={() =>
                              void openB2BProductWhatsApp({
                                product: item,
                                customerType,
                                supportPhone,
                                businessName,
                              })
                            }
                            style={{
                              backgroundColor: "#16A34A",
                              paddingHorizontal: 8,
                              paddingVertical: 6,
                              borderRadius: 8,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                            accessibilityLabel={`Ask admin on WhatsApp about ${item.name}`}
                          >
                            <FontAwesome5 name="whatsapp" size={13} color="#FFFFFF" />
                          </Pressable>
                        ) : null}
                        {(cartItems.find((c) => c.product.id === item.id)?.quantity ?? 0) > 0 &&
                        onUpdateCartQty ? (
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              backgroundColor: COLORS.primary,
                              borderRadius: 8,
                              height: 30,
                              paddingHorizontal: 2,
                            }}
                          >
                            <Pressable
                              onPress={() => {
                                const curr =
                                  cartItems.find((c) => c.product.id === item.id)?.quantity ?? 1;
                                onUpdateCartQty(item.id, curr - 1);
                              }}
                              style={{ paddingHorizontal: 7, height: "100%", justifyContent: "center" }}
                            >
                              <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>
                                −
                              </Text>
                            </Pressable>
                            <Text
                              style={{
                                color: "#FFFFFF",
                                fontSize: 12,
                                fontWeight: "800",
                                minWidth: 14,
                                textAlign: "center",
                              }}
                            >
                              {cartItems.find((c) => c.product.id === item.id)?.quantity ?? 0}
                            </Text>
                            <Pressable
                              onPress={() => {
                                const curr =
                                  cartItems.find((c) => c.product.id === item.id)?.quantity ?? 0;
                                const next =
                                  item.stockQty > 0
                                    ? Math.min(item.stockQty, curr + 1)
                                    : curr + 1;
                                onUpdateCartQty(item.id, next);
                              }}
                              style={{ paddingHorizontal: 7, height: "100%", justifyContent: "center" }}
                            >
                              <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>
                                +
                              </Text>
                            </Pressable>
                          </View>
                        ) : (
                          <Pressable
                            onPress={() => onAddToCart(item)}
                            style={styles.addBtn}
                          >
                            <Text style={styles.addBtnText}>+ Add</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  backGlyph: { fontSize: 18, color: COLORS.onSurface, fontWeight: "700" },
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  pills: { paddingHorizontal: 16, gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
  pillTextActive: { color: COLORS.onPrimary },
  sortRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8 },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  sortChipActive: { backgroundColor: COLORS.primaryContainer },
  sortChipText: { fontSize: 11, fontWeight: "600", color: COLORS.onSurfaceVariant },
  sortChipTextActive: { color: COLORS.onPrimaryContainer, fontWeight: "700" },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 12 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    justifyContent: "space-between",
  },
  imageBox: {
    width: "100%",
    height: 112,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  cardBody: { gap: 4, flex: 1, justifyContent: "space-between" },
  sku: { ...TYPOGRAPHY.meta, fontSize: 10.5, color: COLORS.primary },
  name: { ...TYPOGRAPHY.cardTitle, color: COLORS.onSurface },
  compat: { fontSize: 12, color: COLORS.onSurfaceVariant },
  priceRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  price: { ...TYPOGRAPHY.price, fontSize: 15, color: COLORS.onSurface },
  addBtn: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.onPrimaryContainer },
});
