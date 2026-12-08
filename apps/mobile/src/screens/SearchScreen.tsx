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
import { getApiBaseUrl } from "../lib/api";
import { CustomerType } from "../lib/auth";
import { formatINR, getApplicablePrice, HomeProductCard } from "../lib/home";
import { COLORS } from "../theme/colors";
import { getCachedHomeBrands } from "./HomeScreen";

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
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.searchBar}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search products, SKU, brand, model..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            autoFocus
            returnKeyType="search"
          />
        </View>
        {onOpenFilters ? (
          <Pressable
            onPress={onOpenFilters}
            style={styles.filterHeaderBtn}
            accessibilityLabel="Filter and Sort"
          >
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
        {/* Live Name Suggestions (Brands, Categories, Models, Products) */}
        {trimmedQuery.length >= 1 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Suggestions</Text>
              <Pressable onPress={handleSearch}>
                <Text style={styles.viewAllText}>See all results ›</Text>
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
                        {item.brand} • {item.sku}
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
          <Text style={styles.sectionTitle}>Quick Search</Text>
          <View style={styles.quickSearchGrid}>
            <Pressable onPress={onSearchByBrand} style={styles.quickSearchCard}>
              <Text style={styles.quickSearchTitle}>Search by Brand</Text>
              <Text style={styles.quickSearchDesc}>Apple, Samsung, Xiaomi</Text>
            </Pressable>

            <Pressable onPress={onSearchByModel} style={styles.quickSearchCard}>
              <Text style={styles.quickSearchTitle}>Search by Model</Text>
              <Text style={styles.quickSearchDesc}>Select phone model</Text>
            </Pressable>
          </View>
        </View>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Searches</Text>
              <Pressable onPress={() => onClearRecentSearches?.()}>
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
                  <Text style={styles.searchItemText}>{search}</Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onRemoveRecentSearch?.(search);
                    }}
                    hitSlop={8}
                    accessibilityLabel={`Remove ${search}`}
                  >
                    <Text style={styles.removeText}>Remove</Text>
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
            {effectivePopularSearches.map((search, index) => (
              <Pressable
                key={index}
                onPress={() => handleQuickSearch(search)}
                style={styles.chip}
              >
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
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  clearText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  goBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  goBtnText: {
    color: COLORS.onPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  filterHeaderBtn: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 10,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  filterHeaderBtnText: {
    color: COLORS.onSurface,
    fontSize: 12,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 22,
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
  viewAllText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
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
    borderRadius: 10,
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
    borderRadius: 10,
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
    backgroundColor: COLORS.primaryContainer,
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
    gap: 6,
  },
  quickSearchTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  quickSearchDesc: {
    fontSize: 11.5,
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
  searchItemText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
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
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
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
