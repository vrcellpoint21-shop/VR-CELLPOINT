import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { CustomerType } from "../../auth/services/auth";
import { formatINR, getApplicablePrice, HomeProductCard } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";
import { getCachedHomeBrands } from "../../home/screens/HomeScreen";

interface SearchSuggestionItem {
  id: string;
  type: "brand" | "category" | "model" | "product";
  text: string;
  subtitle: string;
  productId?: string;
}

interface SearchScreenProps {
  initialQuery?: string;
  accessToken?: string;
  customerType?: CustomerType;
  onSearch: (query: string) => void;
  onSearchBySKU?: () => void;
  onSearchByBrand: () => void;
  onSearchByModel: () => void;
  onOpenFilters?: () => void;
  onSelectProduct?: (product: HomeProductCard) => void;
  onBack: () => void;
  onClear?: () => void;
  recentSearches?: string[];
  onClearRecentSearches?: () => void;
  onRemoveRecentSearch?: (query: string) => void;
  popularSearches?: string[];
}

const DEFAULT_POPULAR = [
  "iPhone 14 Display",
  "Samsung Battery",
  "Charging Port",
  "Back Panel",
  "Display Assembly",
  "Battery",
];

export function SearchScreen({
  initialQuery = "",
  accessToken,
  customerType = "B2C",
  onSearch,
  onSearchBySKU,
  onSearchByBrand,
  onSearchByModel,
  onOpenFilters,
  onSelectProduct,
  onBack,
  onClear,
  recentSearches = [],
  onClearRecentSearches,
  onRemoveRecentSearch,
  popularSearches,
}: SearchScreenProps) {
  const effectivePopularSearches =
    popularSearches ??
    (() => {
      const cachedBrands = getCachedHomeBrands()
        .slice(0, 4)
        .map((b) => `${b.name} Display`);
      return cachedBrands.length > 0 ? cachedBrands : DEFAULT_POPULAR;
    })();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [liveResults, setLiveResults] = useState<HomeProductCard[]>([]);
  const [searchingLive, setSearchingLive] = useState(false);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions([]);
      setLiveResults([]);
      setSearchingLive(false);
      return;
    }

    const lower = trimmed.toLowerCase();
    const cachedBrandSuggestions: SearchSuggestionItem[] = getCachedHomeBrands()
      .filter((b) => b.name.toLowerCase().includes(lower))
      .slice(0, 4)
      .map((b) => ({
        id: `cached-brand-${b.id}`,
        type: "brand",
        text: b.name,
        subtitle: "Brand",
      }));
    if (cachedBrandSuggestions.length > 0) {
      setSuggestions((prev) => (prev.length > 0 ? prev : cachedBrandSuggestions));
    }

    const apiBase = getApiBaseUrl();
    if (!apiBase) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingLive(true);
      try {
        const headers: Record<string, string> = {};
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
        const [suggRes, prodRes] = await Promise.all([
          fetch(
            `${apiBase}/api/mobile/search-suggestions?q=${encodeURIComponent(trimmed)}`,
            { headers, signal: controller.signal }
          ),
          trimmed.length >= 2
            ? fetch(
                `${apiBase}/api/mobile/products?q=${encodeURIComponent(trimmed)}`,
                { headers, signal: controller.signal }
              )
            : Promise.resolve(null),
        ]);
        if (suggRes.ok) {
          const suggJson = (await suggRes.json()) as {
            suggestions?: SearchSuggestionItem[];
          };
          if (Array.isArray(suggJson.suggestions)) {
            setSuggestions(suggJson.suggestions);
          }
        }
        if (prodRes && prodRes.ok) {
          const json = (await prodRes.json()) as { products?: HomeProductCard[] };
          setLiveResults(
            Array.isArray(json.products) ? json.products.slice(0, 8) : []
          );
        } else if (trimmed.length < 2) {
          setLiveResults([]);
        }
      } catch {
        // Ignore aborted or transient errors while typing
      } finally {
        if (!controller.signal.aborted) {
          setSearchingLive(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, accessToken]);

  const handleSearch = () => {
    const trimmed = searchQuery.trim();
    if (trimmed) {
      onSearch(trimmed);
    }
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
    onSearch(query);
  };

  const trimmedQuery = searchQuery.trim();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top Search Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.searchBar}>
          <FontAwesome5 name="search" size={14} color={COLORS.onSurfaceVariant} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search products, Product ID, brand, model..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            autoFocus
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable
              onPress={() => {
                setSearchQuery("");
                onClear?.();
              }}
              hitSlop={8}
            >
              <FontAwesome5 name="times-circle" size={14} color={COLORS.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </View>
        {onOpenFilters ? (
          <Pressable
            onPress={onOpenFilters}
            style={styles.filterHeaderBtn}
            accessibilityLabel="Filter and Sort"
          >
            <FontAwesome5 name="sliders-h" size={13} color={COLORS.primary} />
            <Text style={styles.filterHeaderBtnText}>Filter &amp; Sort</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Hero Banner (shown when search box is empty) */}
        {!trimmedQuery && (
          <View style={styles.heroBanner}>
            <View style={styles.heroTextCol}>
              <Text style={styles.heroEyebrow}>FIND YOUR PARTS FASTER</Text>
              <Text style={styles.heroTitle}>Search Mobile Parts</Text>
              <Text style={styles.heroSubtitle}>By Brand, Model or Product</Text>
              <View style={styles.heroAccentBar} />
            </View>
            <View style={styles.heroGraphic}>
              <FontAwesome5 name="mobile-alt" size={34} color={COLORS.primary} />
            </View>
          </View>
        )}

        {/* Live Name Suggestions (Brands, Categories, Models, Products) */}
        {trimmedQuery.length >= 1 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Suggestions</Text>
              <Pressable onPress={handleSearch}>
                <Text style={styles.viewAllText}>See all results ⬺</Text>
              </Pressable>
            </View>
            {searchingLive && suggestions.length === 0 ? (
              <View style={styles.liveLoadingRow}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.liveLoadingText}>Finding suggestions...</Text>
              </View>
            ) : suggestions.length === 0 ? (
              <Text style={styles.noMatchText}>
                No suggestions yet. Press search on your keyboard for all parts.
              </Text>
            ) : (
              <View style={styles.searchItemsList}>
                {suggestions.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleQuickSearch(item.text)}
                    style={styles.suggestionRow}
                  >
                    <Text style={styles.suggestionText} numberOfLines={1}>
                      {item.text}
                    </Text>
                    <Text style={styles.suggestionType}>{item.subtitle}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Live Matching Products */}
        {trimmedQuery.length >= 2 && liveResults.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Matching Products</Text>
            </View>
            <View style={styles.searchItemsList}>
              {liveResults.map((item) => {
                const price = getApplicablePrice(item, customerType);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      onSelectProduct
                        ? onSelectProduct(item)
                        : handleQuickSearch(item.name)
                    }
                    style={styles.liveResultRow}
                  >
                    <View style={styles.liveResultInfo}>
                      <Text style={styles.liveResultName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.liveResultMeta} numberOfLines={1}>
                        {item.brand} ⬢ {item.id}
                      </Text>
                    </View>
                    <Text style={styles.liveResultPrice}>
                      {formatINR(price)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Quick Search Options */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionIconCircle}>
              <FontAwesome5 name="bolt" size={11} color="#FFFFFF" />
            </View>
            <Text style={styles.sectionTitle}>Quick Search</Text>
          </View>
          <View style={styles.quickSearchGrid}>
            <Pressable onPress={onSearchByBrand} style={styles.quickSearchCard}>
              <View style={[styles.quickIconBox, { backgroundColor: COLORS.surfaceContainer }]}>
                <FontAwesome5 name="tag" size={14} color={COLORS.primary} />
              </View>
              <View style={styles.quickTextCol}>
                <Text style={styles.quickSearchTitle}>Search by Brand</Text>
                <Text style={styles.quickSearchDesc} numberOfLines={1}>
                  Apple, Samsung, Xiaomi...
                </Text>
              </View>
              <FontAwesome5 name="chevron-right" size={11} color={COLORS.onSurfaceVariant} />
            </Pressable>

            <Pressable onPress={onSearchByModel} style={styles.quickSearchCard}>
              <View style={[styles.quickIconBox, { backgroundColor: COLORS.surfaceContainerLow }]}>
                <FontAwesome5 name="mobile-alt" size={15} color={COLORS.secondary} />
              </View>
              <View style={styles.quickTextCol}>
                <Text style={styles.quickSearchTitle}>Search by Model</Text>
                <Text style={styles.quickSearchDesc} numberOfLines={1}>
                  Select phone model
                </Text>
              </View>
              <FontAwesome5 name="chevron-right" size={11} color={COLORS.onSurfaceVariant} />
            </Pressable>
          </View>
        </View>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <FontAwesome5 name="history" size={14} color={COLORS.primary} />
                <Text style={styles.sectionTitle}>Recent Searches</Text>
              </View>
              <Pressable
                onPress={() => onClearRecentSearches?.()}
                style={styles.clearAllBtn}
              >
                <FontAwesome5 name="trash-alt" size={12} color={COLORS.primary} />
                <Text style={styles.clearAllText}>Clear All</Text>
              </Pressable>
            </View>
            <View style={styles.searchItemsList}>
              {recentSearches.map((search, index) => (
                <Pressable
                  key={`${search}-${index}`}
                  onPress={() => handleQuickSearch(search)}
                  style={styles.searchItem}
                >
                  <FontAwesome5 name="history" size={13} color={COLORS.onSurfaceVariant} />
                  <Text style={styles.searchItemText} numberOfLines={1}>
                    {search}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onRemoveRecentSearch?.(search);
                    }}
                    hitSlop={8}
                    style={styles.removeBtn}
                    accessibilityLabel={`Remove ${search}`}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                    <FontAwesome5 name="times" size={11} color={COLORS.onSurfaceVariant} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Popular Searches */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <FontAwesome5 name="fire" size={14} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Popular Searches</Text>
          </View>
          <View style={styles.chipsContainer}>
            {effectivePopularSearches.map((search, index) => (
              <Pressable
                key={index}
                onPress={() => handleQuickSearch(search)}
                style={styles.chip}
              >
                <FontAwesome5 name="search" size={11} color={COLORS.primary} />
                <Text style={styles.chipText}>{search}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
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
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  filterHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 10,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
  },
  filterHeaderBtnText: {
    color: COLORS.onSurface,
    fontSize: 12,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
    backgroundColor: "#FAFAFA",
  },
  scrollContent: {
    padding: 16,
    gap: 20,
    paddingBottom: 28,
  },
  heroBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.secondaryContainer,
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
    gap: 4,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: COLORS.onPrimaryContainer,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  heroSubtitle: {
    fontSize: 13,
    color: "#334155",
  },
  heroAccentBar: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    marginTop: 4,
  },
  heroGraphic: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  clearAllText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  liveLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  liveLoadingText: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  noMatchText: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  liveResultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  suggestionText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  suggestionType: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  liveResultInfo: {
    flex: 1,
    gap: 2,
  },
  liveResultName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  liveResultMeta: {
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
  },
  liveResultPrice: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.primary,
  },
  quickSearchGrid: {
    flexDirection: "row",
    gap: 10,
  },
  quickSearchCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },
  quickIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTextCol: {
    flex: 1,
    gap: 2,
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
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  searchItemText: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.onSurface,
    fontWeight: "600",
  },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  removeText: {
    fontSize: 12,
    fontWeight: "600",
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
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.secondaryContainer,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
});
