import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import { CustomerType } from "../../auth/services/auth";
import {
  HomeProductCard,
  formatINR,
  getApplicablePrice,
} from "../../home/services/home";
import { getApiBaseUrl, resolveMobileMediaUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";
import { TYPOGRAPHY, formatDisplayTitle } from "../../../shared/theme/typography";

export interface CategoryListSubcategory {
  id: string;
  name: string;
  imageUrl?: string | null;
  bannerUrl?: string | null;
  isCategoryNode: boolean;
  children?: CategoryListSubcategory[];
}

export interface CategoryListItem {
  id: string;
  name: string;
  imageUrl?: string | null;
  bannerUrl?: string | null;
  productCount?: number;
  subcategories: CategoryListSubcategory[];
}

interface InlineSearchSuggestion {
  id: string;
  type: "brand" | "category" | "model" | "product";
  text: string;
  subtitle: string;
  imageUrl?: string | null;
  productId?: string;
  categoryId?: string;
  brandName?: string;
  modelId?: string;
  modelName?: string;
  sku?: string;
}

interface CategoriesScreenProps {
  customerType?: CustomerType;
  accessToken?: string;
  cartCount?: number;
  cartItems?: Array<{ product: HomeProductCard; quantity: number }>;
  pickupLabel?: string;
  onBack?: () => void;
  onSelectCategory: (category: {
    id: string;
    name: string;
    subId?: string;
    subName?: string;
  }) => void;
  onSelectProduct?: (product: HomeProductCard) => void;
  onAddToCart?: (product: HomeProductCard) => void;
  onUpdateCartQty?: (productId: string, nextQty: number) => void;
  onOpenSearch?: () => void;
  onOpenSkuSearch?: () => void;
  onOpenDeliveryLocation?: () => void;
  onOpenCart?: () => void;
  onOpenNotifications?: () => void;
  onOpenWishlist?: () => void;
}

export function CategoriesScreen({
  customerType = "B2C",
  accessToken,
  cartCount = 0,
  cartItems = [],
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
}: CategoriesScreenProps) {
  const { width: windowWidth } = useWindowDimensions();

  // 2-column dual card width: 16px horizontal padding each side + 12px gap
  const cardWidth = Math.floor((windowWidth - 32 - 12) / 2);

  const [categories, setCategories] = useState<CategoryListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Inline smart search state (searches directly inside Categories page)
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearchQuery, setActiveSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<InlineSearchSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<HomeProductCard[]>([]);
  const [loadingSearchResults, setLoadingSearchResults] = useState(false);

  const loadCategories = useCallback(
    async (isRefresh = false, signal?: AbortSignal) => {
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
          headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : undefined,
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as { categories?: CategoryListItem[] };
        if (Array.isArray(json.categories)) {
          setCategories(json.categories);
        }
      } catch {
        // Keep existing categories on transient network errors
      } finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener("abort", abortFromParent);
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [accessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCategories(false, controller.signal);
    return () => controller.abort();
  }, [loadCategories]);

  // Debounced smart search suggestions
  useEffect(() => {
    const q = searchInput.trim();
    if (!q || !suggestionsOpen) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }
    const apiBase = getApiBaseUrl();
    if (!apiBase) return;

    setLoadingSuggestions(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(
        `${apiBase}/api/mobile/search-suggestions?q=${encodeURIComponent(q)}`,
        { signal: controller.signal }
      )
        .then(async (res) => {
          if (!res.ok) return;
          const json = (await res.json()) as {
            suggestions?: InlineSearchSuggestion[];
          };
          if (!controller.signal.aborted) {
            setSuggestions(
              Array.isArray(json.suggestions) ? json.suggestions : []
            );
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setLoadingSuggestions(false);
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, suggestionsOpen]);

  const runInlineSearch = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      setSuggestionsOpen(false);
      setActiveSearchQuery(trimmed);
      if (!trimmed) {
        setSearchResults([]);
        return;
      }
      const apiBase = getApiBaseUrl();
      if (!apiBase) return;
      setLoadingSearchResults(true);
      try {
        const res = await fetch(
          `${apiBase}/api/mobile/products?q=${encodeURIComponent(trimmed)}&limit=40`,
          {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
          }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { products?: HomeProductCard[] };
        setSearchResults(Array.isArray(json.products) ? json.products : []);
      } catch {
        // Keep current results on transient error
      } finally {
        setLoadingSearchResults(false);
      }
    },
    [accessToken]
  );

  const clearInlineSearch = () => {
    setSearchInput("");
    setActiveSearchQuery("");
    setSearchResults([]);
    setSuggestions([]);
    setSuggestionsOpen(false);
  };

  const toggleSearchBar = () => {
    const nextOpen = !searchBarOpen;
    setSearchBarOpen(nextOpen);
    Animated.timing(searchAnim, {
      toValue: nextOpen ? 1 : 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      if (nextOpen) {
        searchInputRef.current?.focus();
      } else {
        clearInlineSearch();
      }
    });
  };

  const handleSelectSuggestion = (item: InlineSearchSuggestion) => {
    setSuggestionsOpen(false);
    if (item.type === "category" && item.categoryId) {
      const mainMatch = categories.find((c) => c.id === item.categoryId);
      if (mainMatch) {
        onSelectCategory({ id: mainMatch.id, name: mainMatch.name });
        return;
      }
      for (const main of categories) {
        const subMatch = main.subcategories.find(
          (s) => s.id === item.categoryId
        );
        if (subMatch) {
          onSelectCategory({
            id: main.id,
            name: main.name,
            subId: subMatch.id,
            subName: subMatch.name,
          });
          return;
        }
      }
      onSelectCategory({ id: item.categoryId, name: item.text });
      return;
    }
    const query = item.type === "brand" ? item.brandName || item.text : item.text;
    setSearchInput(query);
    void runInlineSearch(query);
  };

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cartItems]);

  // Separate main categories that have subcategories (rendered as sections)
  // from flat main categories (grouped in a 4-column grid section)
  const { sectionCategories, flatCategories } = useMemo(() => {
    const withSubs: CategoryListItem[] = [];
    const withoutSubs: CategoryListItem[] = [];
    for (const cat of categories) {
      if (cat.subcategories && cat.subcategories.length > 0) {
        withSubs.push(cat);
      } else {
        withoutSubs.push(cat);
      }
    }
    return { sectionCategories: withSubs, flatCategories: withoutSubs };
  }, [categories]);

  const renderTile = (params: {
    key: string;
    name: string;
    imageUrl?: string | null;
    onPress: () => void;
  }) => {
    const imgUrl = resolveMobileMediaUrl(params.imageUrl);
    return (
      <Pressable
        key={params.key}
        onPress={params.onPress}
        style={[styles.tileCard, { width: cardWidth }]}
      >
        <View style={styles.tileImageBox}>
          {imgUrl ? (
            <Image
              source={{ uri: imgUrl }}
              style={styles.tileImage}
              resizeMode="contain"
            />
          ) : (
            <FontAwesome5 name="microchip" size={22} color={COLORS.primary} />
          )}
        </View>
        <Text style={styles.tileLabel} numberOfLines={2}>
          {formatDisplayTitle(params.name)}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Clean White Header: Title + Search Icon + Cart Button */}
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>Categories</Text>

        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleSearchBar}
            style={[
              styles.circleIconBtn,
              searchBarOpen && styles.circleIconBtnActive,
            ]}
            accessibilityLabel="Search"
          >
            <FontAwesome5
              name={searchBarOpen ? "times" : "search"}
              size={15}
              color={searchBarOpen ? COLORS.primary : COLORS.onSurface}
            />
          </Pressable>

          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.circleIconBtn}
              accessibilityLabel="Cart"
            >
              <FontAwesome5
                name="shopping-cart"
                size={15}
                color={COLORS.onSurface}
              />
              {cartCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Animated Search Bar (slides down below header on search tap) */}
      <Animated.View
        pointerEvents={searchBarOpen ? "auto" : "none"}
        style={[
          styles.animatedSearchWrap,
          {
            height: searchAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 58],
            }),
            opacity: searchAnim,
            borderBottomWidth: searchBarOpen ? 1 : 0,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.animatedSearchBox,
            {
              transform: [
                {
                  translateY: searchAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-8, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <FontAwesome5
            name="search"
            size={14}
            color={COLORS.primary}
          />
          <TextInput
            ref={searchInputRef}
            value={searchInput}
            onChangeText={(txt) => {
              setSearchInput(txt);
              setSuggestionsOpen(true);
              if (!txt.trim() && activeSearchQuery) {
                setActiveSearchQuery("");
                setSearchResults([]);
              }
            }}
            onFocus={() => {
              if (searchInput.trim()) setSuggestionsOpen(true);
            }}
            onSubmitEditing={() => void runInlineSearch(searchInput)}
            returnKeyType="search"
            placeholder="Search products, brand, model, SKU..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchInput.length > 0 || activeSearchQuery.length > 0 ? (
            <Pressable
              onPress={clearInlineSearch}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <FontAwesome5
                name="times-circle"
                size={14}
                color={COLORS.onSurfaceVariant}
              />
            </Pressable>
          ) : null}
        </Animated.View>
      </Animated.View>

      {/* Inline Suggestions Dropdown */}
      {suggestionsOpen && searchInput.trim().length > 0 ? (
        <View style={styles.suggDropdown}>
          {loadingSuggestions ? (
            <View style={styles.suggLoadingRow}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.suggLoadingText}>Searching...</Text>
            </View>
          ) : suggestions.length === 0 ? (
            <Pressable
              onPress={() => void runInlineSearch(searchInput)}
              style={styles.suggRow}
            >
              <FontAwesome5 name="search" size={12} color={COLORS.primary} />
              <Text style={styles.suggTitle}>
                Search products for &ldquo;{searchInput.trim()}&rdquo;
              </Text>
            </Pressable>
          ) : (
            <ScrollView
              style={styles.suggScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {suggestions.map((item) => {
                const thumb = resolveMobileMediaUrl(item.imageUrl);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectSuggestion(item)}
                    style={styles.suggRow}
                  >
                    {thumb ? (
                      <Image
                        source={{ uri: thumb }}
                        style={styles.suggThumb}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.suggIconBox}>
                        <FontAwesome5
                          name={
                            item.type === "brand"
                              ? "tag"
                              : item.type === "category"
                              ? "folder"
                              : item.type === "model"
                              ? "mobile-alt"
                              : "microchip"
                          }
                          size={12}
                          color={COLORS.primary}
                        />
                      </View>
                    )}
                    <View style={styles.suggTextCol}>
                      <Text style={styles.suggTitle} numberOfLines={1}>
                        {item.text}
                      </Text>
                      <Text style={styles.suggSub} numberOfLines={1}>
                        {item.subtitle}
                        {item.id ? ` · ${item.id}` : ""}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : null}

      {/* Main White Body */}
      <View style={styles.sheetBody}>
        {/* Scrollable Content: Inline Search Results OR Category Sections */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadCategories(true)}
              tintColor={COLORS.primary}
            />
          }
        >
          {activeSearchQuery ? (
            <View style={styles.searchResultsWrap}>
              <View style={styles.searchResultHeader}>
                <Text style={styles.searchResultTitle} numberOfLines={1}>
                  Results for &ldquo;{activeSearchQuery}&rdquo; ({searchResults.length})
                </Text>
                <Pressable onPress={clearInlineSearch}>
                  <Text style={styles.viewAllText}>Clear</Text>
                </Pressable>
              </View>
              {loadingSearchResults ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.stateText}>Searching products...</Text>
                </View>
              ) : searchResults.length === 0 ? (
                <View style={styles.centerBox}>
                  <FontAwesome5
                    name="box-open"
                    size={28}
                    color={COLORS.outlineVariant}
                  />
                  <Text style={styles.emptyTitle}>No matching products</Text>
                  <Text style={styles.stateText}>
                    Try another keyword or clear search to browse categories.
                  </Text>
                </View>
              ) : (
                <View style={styles.searchGrid}>
                  {searchResults.map((item) => {
                    const price = getApplicablePrice(item, customerType);
                    const imgUrl = resolveMobileMediaUrl(item.imageUrl);
                    const inCartQty = cartQtyMap.get(item.id) ?? 0;
                    const outOfStock = item.stockQty <= 0;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => onSelectProduct?.(item)}
                        style={styles.searchCard}
                      >
                        <View style={styles.searchCardImgBox}>
                          {imgUrl ? (
                            <Image
                              source={{ uri: imgUrl }}
                              style={styles.tileImage}
                              resizeMode="contain"
                            />
                          ) : (
                            <FontAwesome5
                              name="microchip"
                              size={22}
                              color={COLORS.outlineVariant}
                            />
                          )}
                        </View>
                        <Text style={styles.searchCardName} numberOfLines={2}>
                          {formatDisplayTitle(item.name)}
                        </Text>
                        <Text style={styles.searchCardSub} numberOfLines={1}>
                          {formatDisplayTitle(item.brand)} · {formatDisplayTitle(item.category)}
                        </Text>
                        <Text style={styles.searchCardPrice}>
                          {formatINR(price)}
                        </Text>
                        {inCartQty > 0 && onUpdateCartQty ? (
                          <View style={styles.stepper}>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                onUpdateCartQty(item.id, inCartQty - 1);
                              }}
                              style={styles.stepperBtn}
                            >
                              <Text style={styles.stepperBtnText}>−</Text>
                            </Pressable>
                            <Text style={styles.stepperQty}>{inCartQty}</Text>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                onUpdateCartQty(item.id, inCartQty + 1);
                              }}
                              style={styles.stepperBtn}
                            >
                              <Text style={styles.stepperBtnText}>+</Text>
                            </Pressable>
                          </View>
                        ) : (
                          <Pressable
                            disabled={outOfStock}
                            onPress={(e) => {
                              e.stopPropagation();
                              onAddToCart?.(item);
                            }}
                            style={[
                              styles.addToCartBtn,
                              outOfStock && styles.addToCartDisabled,
                            ]}
                          >
                            <Text style={styles.addToCartText}>
                              {outOfStock ? "Out of Stock" : "Add to Cart"}
                            </Text>
                          </Pressable>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          ) : loading && categories.length === 0 ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.stateText}>Loading categories...</Text>
            </View>
          ) : categories.length === 0 ? (
            <View style={styles.centerBox}>
              <FontAwesome5
                name="th-large"
                size={28}
                color={COLORS.outlineVariant}
              />
              <Text style={styles.emptyTitle}>No categories available</Text>
              <Text style={styles.stateText}>
                Pull down to refresh once categories are published in Admin.
              </Text>
            </View>
          ) : (
            <View style={styles.section}>
              <View style={styles.grid}>
                {categories.map((cat) =>
                  renderTile({
                    key: cat.id,
                    name: cat.name,
                    imageUrl: cat.imageUrl,
                    onPress: () =>
                      onSelectCategory({ id: cat.id, name: cat.name }),
                  })
                )}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  logoMark: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  logoMarkText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  brandTextCol: {
    flex: 1,
  },
  brandTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  brandSub: {
    color: COLORS.primaryContainer,
    fontSize: 10.5,
    fontWeight: "500",
  },
  headerTitle: {
    flex: 1,
    ...TYPOGRAPHY.pageTitle,
    color: COLORS.onSurface,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  circleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  circleIconBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  animatedSearchWrap: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    justifyContent: "center",
    overflow: "hidden",
    borderBottomColor: "#E2E8F0",
  },
  animatedSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  cartBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E11D48",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  sheetBody: {
    flex: 1,
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },
  topControls: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    backgroundColor: "#FFFFFF",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  locationLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  locationTextCol: {
    flex: 1,
  },
  locationHint: {
    fontSize: 10,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  locationNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  locationName: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    flexShrink: 1,
  },
  dispatchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dispatchTitle: {
    fontSize: 10.5,
    fontWeight: "800",
    color: COLORS.primary,
  },
  dispatchSub: {
    fontSize: 9,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  scanBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    flex: 1,
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.onSurface,
  },
  viewAllText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  tileCard: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    paddingHorizontal: 10,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tileImageBox: {
    width: "100%",
    height: 80,
    borderRadius: 10,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
    overflow: "hidden",
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  tileLabel: {
    ...TYPOGRAPHY.categoryLabel,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  stateText: {
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onSurface,
    paddingVertical: 0,
  },
  suggDropdown: {
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    maxHeight: 260,
    zIndex: 20,
  },
  suggScroll: {
    maxHeight: 256,
  },
  suggLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
  },
  suggLoadingText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  suggRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  suggThumb: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  suggIconBox: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  suggTextCol: {
    flex: 1,
    gap: 1,
  },
  suggTitle: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  suggSub: {
    fontSize: 10.5,
    color: COLORS.onSurfaceVariant,
  },
  searchResultsWrap: {
    gap: 12,
  },
  searchResultHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  searchResultTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  searchGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  searchCard: {
    width: "48.5%",
    backgroundColor: "transparent",
    borderRadius: 12,
    padding: 6,
    gap: 4,
  },
  searchCardImgBox: {
    height: 96,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
    overflow: "hidden",
  },
  searchCardName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.onSurface,
  },
  searchCardSub: {
    ...TYPOGRAPHY.meta,
    color: COLORS.onSurfaceVariant,
  },
  searchCardPrice: {
    ...TYPOGRAPHY.price,
    color: COLORS.onSurface,
  },
  addToCartBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 7,
    paddingVertical: 6,
    alignItems: "center",
    marginTop: 2,
  },
  addToCartDisabled: {
    backgroundColor: "#94A3B8",
  },
  addToCartText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  stepperBtn: {
    paddingHorizontal: 6,
  },
  stepperBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.primary,
  },
  stepperQty: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
});
