import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { HomeBrand } from "../../home/services/home";
import { getApiBaseUrl, resolveMobileMediaUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";
import { TYPOGRAPHY } from "../../../shared/theme/typography";
import { fetchHomePayload, getCachedHomeBrands } from "../../home/screens/HomeScreen";

interface SearchByBrandScreenProps {
  accessToken?: string;
  cartCount?: number;
  onOpenCart?: () => void;
  onSelectBrand: (brandName: string) => void;
  onBack: () => void;
}

export function SearchByBrandScreen({
  accessToken,
  cartCount = 0,
  onOpenCart,
  onSelectBrand,
  onBack,
}: SearchByBrandScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - 32 - 12) / 2);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [searchQuery, setSearchQuery] = useState("");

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
        setSearchQuery("");
      }
    });
  };
  const [brands, setBrands] = useState<HomeBrand[]>(() => getCachedHomeBrands());
  const [loading, setLoading] = useState(() => getCachedHomeBrands().length === 0);

  useEffect(() => {
    let active = true;
    const cached = getCachedHomeBrands();
    if (cached.length > 0) {
      setBrands(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const apiBase = getApiBaseUrl();
    const loadAllBrands = async () => {
      try {
        if (apiBase) {
          const res = await fetch(`${apiBase}/api/mobile/categories`, {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
          });
          if (res.ok) {
            const json = (await res.json()) as {
              brands?: Array<{ id: string; name: string; logoUrl?: string | null }>;
              mobileBrands?: Array<{ id: string; name: string; logoUrl?: string | null }>;
            };
            const merged = new Map<string, HomeBrand>();
            for (const mb of json.mobileBrands ?? []) {
              const key = mb.name.trim().toLowerCase();
              if (!merged.has(key)) {
                merged.set(key, {
                  id: mb.id,
                  name: mb.name,
                  logoUrl: resolveMobileMediaUrl(mb.logoUrl) ?? undefined,
                });
              }
            }
            for (const b of json.brands ?? []) {
              const key = b.name.trim().toLowerCase();
              if (!merged.has(key)) {
                merged.set(key, {
                  id: b.id,
                  name: b.name,
                  logoUrl: resolveMobileMediaUrl(b.logoUrl) ?? undefined,
                });
              } else if (!merged.get(key)?.logoUrl && b.logoUrl) {
                merged.set(key, {
                  ...merged.get(key)!,
                  logoUrl: resolveMobileMediaUrl(b.logoUrl) ?? undefined,
                });
              }
            }
            const list = Array.from(merged.values()).sort((a, b) =>
              a.name.localeCompare(b.name)
            );
            if (active && list.length > 0) {
              setBrands(list);
              return;
            }
          }
        }
        const payload = await fetchHomePayload(accessToken);
        if (active && payload?.brands) {
          setBrands(payload.brands);
        }
      } catch {
        // Keep cached or empty state on error
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAllBrands();

    return () => {
      active = false;
    };
  }, [accessToken]);

  const filteredBrands = brands.filter((brand) =>
    brand.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Go back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Search by Brand</Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleSearchBar}
            style={[
              styles.circleIconBtn,
              searchBarOpen && styles.circleIconBtnActive,
            ]}
            accessibilityLabel="Search brands"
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
              <FontAwesome5 name="shopping-cart" size={15} color={COLORS.onSurface} />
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
            styles.searchBar,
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
          <FontAwesome5 name="search" size={13} color={COLORS.primary} />
          <TextInput
            ref={searchInputRef}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search brands..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <FontAwesome5 name="times-circle" size={14} color={COLORS.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </Animated.View>
      </Animated.View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading brands...</Text>
          </View>
        ) : filteredBrands.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No brands found</Text>
            <Text style={styles.emptySub}>
              {brands.length === 0
                ? "Add active mobile brands in the Admin Panel."
                : "Try a different search term"}
            </Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>All Brands</Text>
            <View style={styles.brandsGrid}>
              {filteredBrands.map((brand) => (
                <Pressable
                  key={brand.id}
                  onPress={() => onSelectBrand(brand.name)}
                  style={[styles.brandCard, { width: cardWidth }]}
                >
                  <View style={styles.brandLogoBox}>
                    {brand.logoUrl ? (
                      <Image
                        source={{ uri: brand.logoUrl }}
                        style={styles.brandLogo}
                        resizeMode="contain"
                        accessibilityLabel={`${brand.name} logo`}
                      />
                    ) : (
                      <Text style={styles.brandInitial}>
                        {brand.name.slice(0, 1).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.brandName} numberOfLines={1}>
                    {brand.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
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
    width: 36,
    height: 36,
    borderRadius: 18,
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
  animatedSearchWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    justifyContent: "center",
    overflow: "hidden",
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 12,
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
  sectionTitle: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.onSurface,
  },
  brandsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  brandCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 8,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  brandLogoBox: {
    width: "100%",
    height: 78,
    borderRadius: 10,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
  brandInitial: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.primary,
  },
  brandName: {
    ...TYPOGRAPHY.categoryLabel,
    fontSize: 13,
    color: COLORS.onSurface,
    textAlign: "center",
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
});
