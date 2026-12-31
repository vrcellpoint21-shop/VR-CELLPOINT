import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl, resolveMobileMediaUrl } from "../../../shared/api/client";
import { TYPOGRAPHY, formatDisplayTitle } from "../../../shared/theme/typography";
import { MobileUser, canViewWholesalePrice, getTierLabel } from "../../auth/services/auth";
import { openB2BProductWhatsApp } from "../../../shared/utils/whatsapp";
import {
  HomeBanner,
  HomeCategory,
  HomePayload,
  HomeProductCard,
  createEmptyHomePayload,
  filterHomeProducts,
  formatINR,
  getApplicablePrice,
} from "../services/home";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { useKeyboardVisible } from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

type BottomTabKey =
  | "home"
  | "categories"
  | "search"
  | "wishlist"
  | "orders"
  | "profile";

type ProductTabKey = "best" | "new" | "offers";

export type HomeSectionFilterKey =
  | "best_sellers"
  | "new_arrivals"
  | "best_deals_today"
  | "offer_of_the_day";

interface HomeScreenProps {
  user: MobileUser;
  accessToken?: string;
  deliveryLocationLabel?: string;
  onOpenDeliveryLocation?: () => void;
  onLogout: () => void;
  onOpenCart?: () => void;
  onOpenOrders?: () => void;
  onOpenCatalog?: () => void;
  onOpenSection?: (section: HomeSectionFilterKey, title: string) => void;
  onOpenCategories?: () => void;
  onOpenBrands?: () => void;
  onSelectBrandForModel?: (brandName: string) => void;
  onOpenCategory?: (category: HomeCategory) => void;
  onOpenWishlist?: () => void;
  onOpenProfile?: () => void;
  onOpenSearch?: (query?: string) => void;
  onOpenSearchFilters?: () => void;
  onAddToCart?: (product: HomeProductCard) => void;
  onToggleWishlist?: (product: HomeProductCard) => void;
  wishlistedIds?: string[];
  onSelectProduct?: (product: HomeProductCard) => void;
  cartItems?: Array<{ product: HomeProductCard; quantity: number }>;
  onUpdateCartQty?: (productId: string, nextQty: number) => void;
  cartCountOverride?: number;
  wishlistCountOverride?: number;
}

const BOTTOM_TABS: Array<{ key: BottomTabKey; label: string; icon: string }> = [
  { key: "home", label: "Home", icon: "home" },
  { key: "categories", label: "Categories", icon: "th-large" },
  { key: "search", label: "Search", icon: "search" },
  { key: "orders", label: "Orders", icon: "box" },
  { key: "profile", label: "Profile", icon: "user" },
];

let cachedHome: {
  token: string;
  payload: HomePayload;
  fetchedAt: number;
} | null = null;
let inFlightHomeFetch: {
  token: string;
  promise: Promise<HomePayload | null>;
} | null = null;

export function clearHomeCache(): void {
  cachedHome = null;
  inFlightHomeFetch = null;
}

export function getCachedHomeBrands() {
  return cachedHome?.payload.brands ?? [];
}

export function getCachedSupportPhone(): string {
  return cachedHome?.payload.supportPhone || "9177371423";
}

export function getCachedHomeProducts(): HomeProductCard[] {
  if (!cachedHome?.payload) return [];
  const seen = new Set<string>();
  const combined: HomeProductCard[] = [];
  for (const item of [
    ...(cachedHome.payload.bestSellers ?? []),
    ...(cachedHome.payload.newArrivals ?? []),
  ]) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      combined.push(item);
    }
  }
  return combined;
}

export async function fetchHomePayload(
  accessToken?: string,
  customerTypeKey = ""
): Promise<HomePayload | null> {
  const apiBase = getApiBaseUrl();
  if (!apiBase) return null;
  const tokenKey = `${accessToken ?? ""}:${customerTypeKey}`;
  if (inFlightHomeFetch && inFlightHomeFetch.token === tokenKey) {
    return inFlightHomeFetch.promise;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  const promise = (async (): Promise<HomePayload | null> => {
    try {
      const res = await fetch(`${apiBase}/api/mobile/home`, {
        cache: "no-store",
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Failed to load home feed");
      const data = (await res.json()) as Partial<HomePayload> | null;
      const normalizeProduct = (p: HomeProductCard): HomeProductCard => ({
        ...p,
        imageUrl: resolveMobileMediaUrl(p.imageUrl) ?? undefined,
        imageUrls: Array.isArray(p.imageUrls)
          ? p.imageUrls
            .map((u) => resolveMobileMediaUrl(u))
            .filter((u): u is string => Boolean(u))
          : undefined,
      });
      const normalized: HomePayload = {
        banners: Array.isArray(data?.banners)
          ? data.banners.map((b) => ({
            ...b,
            imageUrl: resolveMobileMediaUrl(b.imageUrl),
          }))
          : [],
        categories: Array.isArray(data?.categories)
          ? data.categories.map((c) => ({
            ...c,
            imageUrl: resolveMobileMediaUrl(c.imageUrl),
          }))
          : [],
        brands: Array.isArray(data?.brands)
          ? data.brands.map((b) => ({
            ...b,
            logoUrl: resolveMobileMediaUrl(b.logoUrl),
            mobileImageUrl: resolveMobileMediaUrl(b.mobileImageUrl),
          }))
          : [],
        bestDealsToday: Array.isArray(data?.bestDealsToday)
          ? data.bestDealsToday.map(normalizeProduct)
          : [],
        offersOfTheDay: Array.isArray(data?.offersOfTheDay)
          ? data.offersOfTheDay.map(normalizeProduct)
          : [],
        bestSellers: Array.isArray(data?.bestSellers)
          ? data.bestSellers.map(normalizeProduct)
          : [],
        newArrivals: Array.isArray(data?.newArrivals)
          ? data.newArrivals.map(normalizeProduct)
          : [],
        recentlyViewed: Array.isArray(data?.recentlyViewed)
          ? data.recentlyViewed.map(normalizeProduct)
          : [],
        wishlistCount:
          typeof data?.wishlistCount === "number" ? data.wishlistCount : 0,
        cartCount: typeof data?.cartCount === "number" ? data.cartCount : 0,
        supportPhone:
          typeof data?.supportPhone === "string" ? data.supportPhone : undefined,
      };
      cachedHome = {
        token: tokenKey,
        payload: normalized,
        fetchedAt: Date.now(),
      };
      return normalized;
    } finally {
      clearTimeout(timeoutId);
      if (inFlightHomeFetch?.token === tokenKey) {
        inFlightHomeFetch = null;
      }
    }
  })();

  inFlightHomeFetch = { token: tokenKey, promise };
  return promise;
}

export function prefetchHomeFeed(
  accessToken?: string,
  customerTypeKey = ""
): void {
  const tokenKey = `${accessToken ?? ""}:${customerTypeKey}`;
  const isFresh =
    cachedHome &&
    cachedHome.token === tokenKey &&
    Date.now() - cachedHome.fetchedAt < 30000;
  if (isFresh) return;
  void fetchHomePayload(accessToken, customerTypeKey).catch(() => undefined);
}

function getCategoryFaIcon(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("display") || n.includes("touch") || n.includes("screen")) return "mobile-alt";
  if (n.includes("batter")) return "battery-full";
  if (n.includes("cable")) return "plug";
  if (n.includes("charger") || n.includes("charging")) return "bolt";
  if (n.includes("camera")) return "camera";
  if (n.includes("audio") || n.includes("speaker") || n.includes("mic")) return "volume-up";
  if (n.includes("flex")) return "microchip";
  if (n.includes("body") || n.includes("housing") || n.includes("panel") || n.includes("frame")) return "shield-alt";
  if (n.includes("motherboard") || n.includes("ic")) return "memory";
  if (n.includes("sensor")) return "broadcast-tower";
  if (n.includes("accessor") || n.includes("earphone")) return "headphones";
  if (n.includes("tool") || n.includes("repair")) return "tools";
  if (n.includes("adhesive") || n.includes("consumable") || n.includes("glue")) return "tint";
  if (n.includes("sim") || n.includes("memory")) return "sim-card";
  return "th-large";
}

export function HomeScreen({
  user,
  accessToken,
  deliveryLocationLabel = "Select Delivery Location",
  onOpenDeliveryLocation,
  onOpenCart,
  onOpenOrders,
  onOpenCatalog,
  onOpenSection,
  onOpenCategories,
  onOpenBrands,
  onSelectBrandForModel,
  onOpenCategory,
  onOpenWishlist,
  onOpenProfile,
  onOpenSearch,
  onOpenSearchFilters,
  onAddToCart,
  onToggleWishlist,
  wishlistedIds = [],
  onSelectProduct,
  cartItems = [],
  onUpdateCartQty,
  cartCountOverride,
  wishlistCountOverride,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const keyboardVisible = useKeyboardVisible();
  const heroCardWidth = Math.max(280, windowWidth - 16);
  const [bannerHeights, setBannerHeights] = useState<Record<string, number>>({});
  const [bannerErrors, setBannerErrors] = useState<Record<string, boolean>>({});
  const defaultHeroBannerHeight = Math.max(175, Math.round(heroCardWidth * 0.48));
  const gridCardWidth = Math.floor((windowWidth - 32 - 10 - 2) / 2);
  const promoGridCardWidth = Math.floor((windowWidth - 32 - 24 - 10 - 4) / 2);
  const brandGridWidth = Math.floor((windowWidth - 32 - 24) / 4);
  const dealGridCardWidth = Math.floor((windowWidth - 60) / 2);

  const tokenKey = `${accessToken ?? ""}:${user.customerType}`;
  const [payload, setPayload] = useState<HomePayload>(() =>
    cachedHome && cachedHome.token === tokenKey
      ? cachedHome.payload
      : createEmptyHomePayload()
  );
  const [loading, setLoading] = useState(
    () => !(cachedHome && cachedHome.token === tokenKey)
  );
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All Parts");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<BottomTabKey>("home");
  const [activeProductTab, setActiveProductTab] =
    useState<ProductTabKey>("best");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [homeSuggestions, setHomeSuggestions] = useState<
    Array<{ id: string; text: string; subtitle: string }>
  >([]);
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setHomeSuggestions([]);
      return;
    }

    const lower = trimmed.toLowerCase();
    const local: Array<{ id: string; text: string; subtitle: string }> = [];
    const seen = new Set<string>();
    const addLocal = (id: string, text: string, subtitle: string) => {
      const key = text.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      local.push({ id, text, subtitle });
    };

    for (const b of payload.brands) {
      if (b.name.toLowerCase().includes(lower)) {
        addLocal(`hb-${b.id}`, b.name, "Brand");
      }
    }
    for (const c of payload.categories) {
      if (c.name.toLowerCase().includes(lower)) {
        addLocal(`hc-${c.id}`, c.name, "Category");
      }
    }
    for (const p of [...payload.bestSellers, ...payload.newArrivals]) {
      if (
        p.name.toLowerCase().includes(lower) ||
        p.brand.toLowerCase().includes(lower)
      ) {
        addLocal(`hp-${p.id}`, p.name, p.brand);
      }
    }
    setHomeSuggestions(local.slice(0, 6));

    const apiBase = getApiBaseUrl();
    if (!apiBase) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${apiBase}/api/mobile/search-suggestions?q=${encodeURIComponent(trimmed)}`,
          {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
            signal: controller.signal,
          }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          suggestions?: Array<{ id: string; text: string; subtitle: string }>;
        };
        if (Array.isArray(json.suggestions) && json.suggestions.length > 0) {
          setHomeSuggestions(json.suggestions.slice(0, 8));
        }
      } catch {
        // Ignore aborted or transient errors while typing
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, accessToken, payload.brands, payload.categories, payload.bestSellers, payload.newArrivals]);

  const tierInfo = getTierLabel(user.customerType);

  const inFlightRef = useRef(false);

  const loadFeed = async (isRefresh = false) => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (inFlightRef.current && !isRefresh) return;
    inFlightRef.current = true;
    if (isRefresh) setRefreshing(true);
    else if (!cachedHome || cachedHome.token !== tokenKey) {
      setLoading(true);
    }

    try {
      const normalized = await fetchHomePayload(accessToken, user.customerType);
      if (normalized) {
        setPayload(normalized);
        setStatusNotice(null);
      }
    } catch {
      if (
        payload.banners.length === 0 &&
        payload.categories.length === 0 &&
        payload.bestSellers.length === 0
      ) {
        setStatusNotice("Unable to load latest catalog. Pull down to refresh.");
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (cachedHome && cachedHome.token === tokenKey) {
      setPayload(cachedHome.payload);
      setLoading(false);
    }
    void loadFeed(false);
  }, [accessToken, user.customerType]);

  const applyFilters = (items: HomeProductCard[]) => {
    const byQuery = filterHomeProducts(items, searchQuery);
    return byQuery.filter((item) => {
      const matchCat =
        selectedCategory === "All Parts" ||
        (item.category ?? "").toLowerCase() === selectedCategory.toLowerCase();
      const matchBrand =
        !selectedBrand ||
        (item.brand ?? "").toLowerCase() === selectedBrand.toLowerCase();
      return matchCat && matchBrand;
    });
  };

  const filteredBestSellers = useMemo(
    () => applyFilters(payload.bestSellers),
    [payload.bestSellers, searchQuery, selectedCategory, selectedBrand]
  );

  const filteredNewArrivals = useMemo(
    () => applyFilters(payload.newArrivals),
    [payload.newArrivals, searchQuery, selectedCategory, selectedBrand]
  );

  const renderProductCard = (
    product: HomeProductCard,
    keyPrefix: string,
    cardWidthOverride?: number
  ) => {
    const applicablePrice = getApplicablePrice(product, user.customerType);
    const inStock = product.stockQty > 0;
    const isWishlisted = wishlistedIds.includes(product.id);
    const discountPct =
      product.mrp && product.mrp > applicablePrice
        ? Math.round(((product.mrp - applicablePrice) / product.mrp) * 100)
        : 0;

    return (
      <Pressable
        key={`${keyPrefix}-${product.id}`}
        onPress={() => onSelectProduct?.(product)}
        style={[
          styles.productCard,
          { width: cardWidthOverride ?? gridCardWidth },
        ]}
      >
        <View style={styles.productImageBox}>
          {product.imageUrl &&
            (product.imageUrl.startsWith("http") ||
              product.imageUrl.startsWith("data:image/")) ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
              accessibilityLabel={product.name}
            />
          ) : (
            <FontAwesome5
              name="microchip"
              size={26}
              color={COLORS.outlineVariant}
            />
          )}
          <Pressable
            onPress={() => onToggleWishlist?.(product)}
            style={styles.wishlistHeartBtn}
            hitSlop={6}
            accessibilityLabel="Toggle Wishlist"
          >
            <FontAwesome5
              name="heart"
              solid={isWishlisted}
              size={13}
              color={isWishlisted ? COLORS.error : COLORS.onSurfaceVariant}
            />
          </Pressable>
        </View>

        <Text style={[styles.productName, { minHeight: 36 }]} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.priceLine}>
          <Text style={styles.priceValue} numberOfLines={1}>
            {formatINR(applicablePrice)}
          </Text>
          {product.mrp && product.mrp > applicablePrice ? (
            <Text style={styles.mrpText} numberOfLines={1}>
              {formatINR(product.mrp)}
            </Text>
          ) : null}
          {discountPct > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>-{discountPct}%</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBottomRow}>
          {canViewWholesalePrice(user.customerType) ? (
            <Pressable
              onPress={() =>
                void openB2BProductWhatsApp({
                  product,
                  customerType: user.customerType,
                  supportPhone: payload.supportPhone,
                  businessName: user.businessName || user.fullName,
                })
              }
              style={styles.whatsappCardBtn}
              accessibilityLabel={`Ask admin on WhatsApp about ${product.name}`}
            >
              <FontAwesome5 name="whatsapp" size={14} color="#FFFFFF" />
            </Pressable>
          ) : null}
          {(cartQtyMap[product.id] ?? 0) > 0 && onUpdateCartQty ? (
            <View style={[styles.cardStepper, { flex: 1, justifyContent: "space-between" }]}>
              <Pressable
                onPress={() =>
                  onUpdateCartQty(
                    product.id,
                    (cartQtyMap[product.id] ?? 1) - 1
                  )
                }
                style={styles.cardStepperBtn}
                accessibilityLabel={`Decrease ${product.name} quantity`}
              >
                <Text style={styles.cardStepperGlyph}>−</Text>
              </Pressable>
              <Text style={styles.cardStepperVal}>{cartQtyMap[product.id]}</Text>
              <Pressable
                onPress={() => {
                  const curr = cartQtyMap[product.id] ?? 0;
                  const next = inStock
                    ? Math.min(product.stockQty, curr + 1)
                    : curr + 1;
                  onUpdateCartQty(product.id, next);
                }}
                style={styles.cardStepperBtn}
                accessibilityLabel={`Increase ${product.name} quantity`}
              >
                <Text style={styles.cardStepperGlyph}>+</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => onAddToCart?.(product)}
              style={[styles.flipkartDealAddBtn, { flex: 1, marginTop: 0 }]}
              accessibilityLabel={`Add ${product.name} to cart`}
            >
              <Text style={styles.flipkartDealAddText}>Add to Cart</Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  };

  const renderSectionDealCard = (
    item: HomeProductCard,
    keyPrefix: string,
    variant: "deal" | "offer"
  ) => {
    const price = getApplicablePrice(item, user.customerType);
    const disc =
      item.mrp && item.mrp > price
        ? Math.round(((item.mrp - price) / item.mrp) * 100)
        : 0;
    const qty = cartQtyMap[item.id] ?? 0;
    const isWishlisted = wishlistedIds.includes(item.id);
    const inStock = item.stockQty > 0;

    return (
      <Pressable
        key={`${keyPrefix}-${item.id}`}
        onPress={() => onSelectProduct?.(item)}
        style={[
          styles.flipkartDealCard,
          variant === "offer" && styles.offerDealCardBorder,
        ]}
      >
        <View style={styles.flipkartDealImgBox}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
            />
          ) : (
            <FontAwesome5
              name={variant === "offer" ? "bolt" : "mobile-alt"}
              size={26}
              color={COLORS.primary}
            />
          )}
          {disc > 0 || variant === "offer" ? (
            <View
              style={
                variant === "offer" ? styles.offerDayTag : styles.flipkartOffBadge
              }
            >
              <Text
                style={
                  variant === "offer"
                    ? styles.offerDayTagText
                    : styles.flipkartOffBadgeText
                }
              >
                {disc > 0 ? `${disc}% OFF` : "DEAL"}
              </Text>
            </View>
          ) : null}
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleWishlist?.(item);
            }}
            style={styles.wishlistHeartBtn}
            hitSlop={6}
            accessibilityLabel="Toggle Wishlist"
          >
            <FontAwesome5
              name="heart"
              solid={isWishlisted}
              size={12}
              color={isWishlisted ? COLORS.error : COLORS.onSurfaceVariant}
            />
          </Pressable>
        </View>
        <Text style={[styles.productName, { minHeight: 36 }]} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.priceLine}>
          <Text style={styles.priceValue} numberOfLines={1}>
            {formatINR(price)}
          </Text>
          {item.mrp && item.mrp > price ? (
            <Text style={styles.mrpText} numberOfLines={1}>
              {formatINR(item.mrp)}
            </Text>
          ) : null}
        </View>
        <View style={styles.cardBottomRow}>
          {canViewWholesalePrice(user.customerType) ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void openB2BProductWhatsApp({
                  product: item,
                  customerType: user.customerType,
                  supportPhone: payload.supportPhone,
                  businessName: user.businessName || user.fullName,
                });
              }}
              style={styles.whatsappCardBtn}
              accessibilityLabel={`Ask admin on WhatsApp about ${item.name}`}
            >
              <FontAwesome5 name="whatsapp" size={14} color="#FFFFFF" />
            </Pressable>
          ) : null}
          {qty > 0 && onUpdateCartQty ? (
            <View style={[styles.cardStepper, { flex: 1, justifyContent: "space-between" }]}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onUpdateCartQty(item.id, qty - 1);
                }}
                style={styles.cardStepperBtn}
              >
                <Text style={styles.cardStepperGlyph}>−</Text>
              </Pressable>
              <Text style={styles.cardStepperVal}>{qty}</Text>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  const next = inStock
                    ? Math.min(item.stockQty, qty + 1)
                    : qty + 1;
                  onUpdateCartQty(item.id, next);
                }}
                style={styles.cardStepperBtn}
              >
                <Text style={styles.cardStepperGlyph}>+</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onAddToCart?.(item);
              }}
              style={[styles.flipkartDealAddBtn, { flex: 1, marginTop: 0 }]}
            >
              <Text style={styles.flipkartDealAddText}>Add to Cart</Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  };

  // ── 5 Flipkart-style Banner Layers ──────────────────────────────────────────
  const heroBanners = useMemo(
    () =>
      payload.banners.filter(
        (b) => !b.placement || b.placement === "HERO_CAROUSEL"
      ),
    [payload.banners]
  );
  const stripBanners = useMemo(
    () => payload.banners.filter((b) => b.placement === "DEAL_STRIP"),
    [payload.banners]
  );
  const midBanners = useMemo(
    () => payload.banners.filter((b) => b.placement === "MID_SHOWCASE"),
    [payload.banners]
  );
  const spotlightBanners = useMemo(
    () => payload.banners.filter((b) => b.placement === "SPOTLIGHT"),
    [payload.banners]
  );
  const bottomBanners = useMemo(
    () => payload.banners.filter((b) => b.placement === "BOTTOM_PROMO"),
    [payload.banners]
  );

  const heroScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => {
        const next = (prev + 1) % heroBanners.length;
        heroScrollRef.current?.scrollTo({
          x: next * heroCardWidth,
          animated: true,
        });
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [heroBanners.length, heroCardWidth]);

  // ── 3-Column Category Grid Dimensions (large, crisp category images) ────────
  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cartItems) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cartItems]);

  const floatingCartCount =
    cartCountOverride ??
    (cartItems.length > 0
      ? cartItems.reduce((sum, i) => sum + i.quantity, 0)
      : payload.cartCount);
  const floatingCartTotal = cartItems.reduce(
    (sum, i) => sum + getApplicablePrice(i.product, user.customerType) * i.quantity,
    0
  );

  const CAT_COL_WIDTH = Math.max(72, Math.floor((windowWidth - 32 - 24) / 4));

  // ── Continuous Auto-Scrolling Mobile Brand Carousel ─────────────────────────
  const brandScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const brandScrollOffsetRef = useRef(0);
  const brandPausedRef = useRef(false);
  const brandResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldLoopBrands = payload.brands.length > 3;
  const marqueeBrands = useMemo(
    () =>
      shouldLoopBrands
        ? [...payload.brands, ...payload.brands]
        : payload.brands,
    [payload.brands, shouldLoopBrands]
  );

  useEffect(() => {
    if (!shouldLoopBrands) return;
    const approxBrandWidth = 128;
    const singleSetWidth = payload.brands.length * approxBrandWidth;
    const timer = setInterval(() => {
      if (brandPausedRef.current) return;
      let nextX = brandScrollOffsetRef.current + 0.75;
      if (nextX >= singleSetWidth) {
        nextX = nextX - singleSetWidth;
      }
      brandScrollOffsetRef.current = nextX;
      brandScrollRef.current?.scrollTo({ x: nextX, animated: false });
    }, 30);
    return () => {
      clearInterval(timer);
      if (brandResumeTimerRef.current) clearTimeout(brandResumeTimerRef.current);
    };
  }, [payload.brands.length, shouldLoopBrands]);

  const pauseBrandScroll = () => {
    brandPausedRef.current = true;
    if (brandResumeTimerRef.current) clearTimeout(brandResumeTimerRef.current);
  };

  const scheduleBrandResume = () => {
    if (brandResumeTimerRef.current) clearTimeout(brandResumeTimerRef.current);
    brandResumeTimerRef.current = setTimeout(() => {
      brandPausedRef.current = false;
    }, 1500);
  };

  const handleBannerPress = (banner: HomeBanner) => {
    if (banner.targetType === "CATEGORY" && banner.targetValue) {
      setSelectedCategory(banner.targetValue);
      return;
    }
    if (banner.targetType === "PRODUCT" && banner.targetValue) {
      setSearchQuery(banner.targetValue);
      return;
    }
    if (onOpenCatalog) {
      onOpenCatalog();
    } else {
      setActiveTab("categories");
    }
  };

  const renderCategoryTile = (cat: HomeCategory) => {
    const isSelected =
      selectedCategory.toLowerCase() === cat.name.toLowerCase();
    return (
      <Pressable
        key={cat.id}
        onPress={() => {
          if (onOpenCategory) {
            onOpenCategory(cat);
          } else {
            setSelectedCategory(isSelected ? "All Parts" : cat.name);
          }
        }}
        style={[styles.categoryTile, { width: CAT_COL_WIDTH }]}
      >
        <View
          style={[
            styles.categoryImageWrap,
            isSelected && styles.categoryImageWrapActive,
          ]}
        >
          {cat.imageUrl ? (
            <Image
              source={{ uri: cat.imageUrl }}
              style={styles.categoryTileImage}
              resizeMode="contain"
              accessibilityLabel={`${cat.name} category image`}
            />
          ) : (
            <Text style={styles.categoryTileGlyph}>◈</Text>
          )}
        </View>
        <Text
          style={[
            styles.categoryTileName,
            isSelected && styles.categoryTileNameActive,
          ]}
          numberOfLines={2}
        >
          {formatDisplayTitle(cat.name)}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadFeed(true)}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Header (scrolls with page) */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandGroup}>
            <Image
              source={require("../../../../assets/branding/logo.png")}
              style={styles.headerLogo}
              resizeMode="contain"
              accessibilityLabel="VR Mall Logo"
            />
            <View style={styles.brandTextWrap}>
              <Text style={styles.headerBrandTitle} numberOfLines={1}>
                VR MALL
              </Text>
              <Text style={styles.headerBrandSub} numberOfLines={1}>
                MOBILE SPARE PARTS
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                if (onOpenWishlist) onOpenWishlist();
                else setActiveTab("wishlist");
              }}
              style={styles.iconButton}
              accessibilityLabel="Wishlist"
            >
              <FontAwesome5 name="heart" size={17} color="#FFFFFF" />
              {(wishlistCountOverride ?? payload.wishlistCount) > 0 ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {wishlistCountOverride ?? payload.wishlistCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => onOpenCart?.()}
              style={styles.iconButton}
              accessibilityLabel="Shopping Cart"
            >
              <FontAwesome5
                name="shopping-cart"
                size={16}
                color="#FFFFFF"
              />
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
          <FontAwesome5
            name="search"
            size={15}
            color="#64748B"
            style={styles.searchIcon}
          />
          <TextInput
            ref={searchInputRef}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search mobile spare parts, brands & models"
            placeholderTextColor="#64748B"
            returnKeyType="search"
            onSubmitEditing={() => onOpenSearch?.(searchQuery.trim() || undefined)}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery("")}
              hitSlop={8}
              style={styles.clearBtn}
              accessibilityLabel="Clear search"
            >
              <FontAwesome5
                name="times-circle"
                size={16}
                color="#64748B"
                solid
              />
            </Pressable>
          ) : (
            <View style={styles.searchRightActions}>
              <View style={styles.searchDivider} />
              <Pressable
                onPress={() => (onOpenSearchFilters ?? onOpenSearch)?.()}
                hitSlop={8}
                style={styles.scanBtn}
                accessibilityLabel="Filter Search"
              >
                <FontAwesome5
                  name="sliders-h"
                  size={15}
                  color={COLORS.primary}
                />
              </Pressable>
            </View>
          )}
        </View>

        {/* Quick Category Strip inside Orange Header */}
        {payload.categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.headerCatStrip}
          >
            {payload.categories.slice(0, 10).map((cat) => {
              const active =
                selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <Pressable
                  key={`hdr-cat-${cat.id}`}
                  onPress={() => {
                    if (onOpenCategory) {
                      onOpenCategory(cat);
                    } else {
                      setSelectedCategory(active ? "All Parts" : cat.name);
                    }
                  }}
                  style={styles.headerCatItem}
                >
                  <View
                    style={[
                      styles.headerCatIconBox,
                      active && styles.headerCatIconBoxActive,
                    ]}
                  >
                    <FontAwesome5
                      name={getCategoryFaIcon(cat.name)}
                      size={16}
                      color={active ? COLORS.primary : "#FFFFFF"}
                    />
                  </View>
                  <Text
                    style={[
                      styles.headerCatLabel,
                      active && styles.headerCatLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {formatDisplayTitle(cat.name.split("&")[0].trim())}
                  </Text>
                  {active ? <View style={styles.headerCatUnderline} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {searchQuery.trim().length > 0 && homeSuggestions.length > 0 ? (
          <View style={styles.homeSuggestionsBox}>
            {homeSuggestions.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => {
                  setSearchQuery("");
                  setHomeSuggestions([]);
                  onOpenSearch?.(s.text);
                }}
                style={styles.homeSuggestionRow}
              >
                <Text style={styles.homeSuggestionText} numberOfLines={1}>
                  {s.text}
                </Text>
                <Text style={styles.homeSuggestionType}>{s.subtitle}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        </View>

        <>
          {/* Layer 1: Hero Banner Carousel */}
            {heroBanners.length > 0 ? (
              <View style={styles.heroCarouselWrap}>
                <View pointerEvents="none" style={styles.heroBlueBackdrop} />
                <ScrollView
                  ref={heroScrollRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => {
                    const idx = Math.round(
                      e.nativeEvent.contentOffset.x / heroCardWidth
                    );
                    setHeroSlideIndex(
                      Math.max(0, Math.min(idx, heroBanners.length - 1))
                    );
                  }}
                >
                  {heroBanners.map((banner) => {
                    const hasImg =
                      Boolean(
                        banner.imageUrl &&
                        (banner.imageUrl.startsWith("http") ||
                          banner.imageUrl.startsWith("data:image/"))
                      ) && !bannerErrors[banner.id];
                    const computedHeight =
                      bannerHeights[banner.id] ?? defaultHeroBannerHeight;
                    const imageSource = banner.imageUrl?.startsWith("data:image/")
                      ? { uri: banner.imageUrl }
                      : { uri: banner.imageUrl!, cache: "force-cache" as const };
                    return (
                      <Pressable
                        key={banner.id}
                        onPress={() => handleBannerPress(banner)}
                        style={[
                          styles.heroCard,
                          { width: heroCardWidth },
                          hasImg && [
                            styles.heroCardFullImage,
                            { height: computedHeight },
                          ],
                        ]}
                      >
                        {hasImg ? (
                          <View style={styles.heroImageFill}>
                            <Image
                              source={imageSource}
                              style={styles.heroContainImage}
                              resizeMode="cover"
                              onLoad={(e) => {
                                const src = e.nativeEvent?.source;
                                if (src?.width && src?.height) {
                                  const naturalH = Math.round(
                                    heroCardWidth * (src.height / src.width)
                                  );
                                  const clampedH = Math.max(175, Math.min(280, naturalH));
                                  setBannerHeights((prev) =>
                                    prev[banner.id] === clampedH
                                      ? prev
                                      : { ...prev, [banner.id]: clampedH }
                                  );
                                }
                              }}
                              onError={() => {
                                setBannerErrors((prev) => ({
                                  ...prev,
                                  [banner.id]: true,
                                }));
                              }}
                              accessibilityLabel={banner.title}
                            />
                          </View>
                        ) : (
                          <>
                            <View style={styles.heroLeft}>
                              <View style={styles.heroBadge}>
                                <Text style={styles.heroBadgeText}>
                                  {banner.badge}
                                </Text>
                              </View>
                              <Text style={styles.heroTitle} numberOfLines={2}>
                                {banner.title}
                              </Text>
                              <Text style={styles.heroSubtitle} numberOfLines={3}>
                                {banner.subtitle}
                              </Text>
                              <View style={styles.heroCta}>
                                <Text style={styles.heroCtaText}>Shop Now →</Text>
                              </View>
                            </View>

                            <View style={styles.heroRight}>
                              <View style={styles.heroStageCircle}>
                                <Image
                                  source={require("../../../../assets/auth/login-spare-parts.png")}
                                  style={styles.heroImage}
                                  resizeMode="contain"
                                  accessibilityLabel={banner.title}
                                />
                              </View>
                            </View>
                          </>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.heroDotsRow}>
                  {heroBanners.map((b, idx) => (
                    <View
                      key={b.id}
                      style={[
                        styles.heroDot,
                        idx === heroSlideIndex && styles.heroDotActive,
                      ]}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* 1. Best Deals Today */}
            {(payload.bestDealsToday?.length ?? 0) > 0 ? (
              <View style={styles.flipkartDealsSection}>
                <View style={styles.flipkartDealsHeader}>
                  <View>
                    <Text style={styles.flipkartDealsTitle}>Best Deals Today</Text>
                    <Text style={styles.flipkartDealsSub}>
                      Top savings handpicked for you
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      onOpenSection
                        ? onOpenSection("best_deals_today", "Best Deals Today")
                        : onOpenCatalog?.()
                    }
                    style={styles.flipkartViewAllBtn}
                  >
                    <Text style={styles.flipkartViewAllText}>View All ›</Text>
                  </Pressable>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dealHorizontalListPlain}
                >
                  {applyFilters(payload.bestDealsToday ?? []).map((item) =>
                    renderSectionDealCard(item, "bdt", "deal")
                  )}
                </ScrollView>
              </View>
            ) : null}

            {/* Layer 2: Deal / Offer Strip Banner */}
            {stripBanners.map((banner) => {
              const hasImg =
                banner.imageUrl &&
                (banner.imageUrl.startsWith("http") ||
                  banner.imageUrl.startsWith("data:image/"));
              return (
                <Pressable
                  key={banner.id}
                  onPress={() => handleBannerPress(banner)}
                  style={[
                    styles.stripBanner,
                    hasImg && styles.fullImageBannerCard,
                  ]}
                >
                  {hasImg ? (
                    <Image
                      source={{ uri: banner.imageUrl! }}
                      style={styles.stripFullImage}
                      resizeMode="cover"
                      accessibilityLabel={banner.title}
                    />
                  ) : (
                    <>
                      <View style={styles.stripBannerBody}>
                        <View style={styles.stripBadge}>
                          <Text style={styles.stripBadgeText}>{banner.badge}</Text>
                        </View>
                        <Text style={styles.stripTitle} numberOfLines={1}>
                          {banner.title}
                        </Text>
                        {banner.subtitle ? (
                          <Text style={styles.stripSub} numberOfLines={1}>
                            {banner.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.stripArrow}>›</Text>
                    </>
                  )}
                </Pressable>
              );
            })}

            {/* Shop by Mobile Brand & Model (4-Column Grid) */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Shop by Mobile Brand &amp; Model</Text>
                {selectedBrand ? (
                  <Pressable onPress={() => setSelectedBrand(null)}>
                    <Text style={styles.sectionAction}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.brandGrid5}>
                {payload.brands.slice(0, 8).map((brand) => {
                  const active = selectedBrand === brand.name;
                  return (
                    <Pressable
                      key={`brand-grid-${brand.id}`}
                      onPress={() => {
                        if (onSelectBrandForModel) {
                          onSelectBrandForModel(brand.name);
                        } else {
                          setSelectedBrand(active ? null : brand.name);
                        }
                      }}
                      accessibilityLabel={brand.name}
                      style={[
                        styles.brandGridCard,
                        { width: brandGridWidth },
                        active && styles.brandChipActive,
                      ]}
                    >
                      <View style={styles.brandGridLogoBox}>
                        {brand.mobileImageUrl ? (
                          <View style={styles.brandGridCombo}>
                            {brand.logoUrl ? (
                              <Image
                                source={{ uri: brand.logoUrl }}
                                style={styles.brandGridMiniLogo}
                                resizeMode="contain"
                                accessibilityLabel={`${brand.name} logo`}
                              />
                            ) : null}
                            <Image
                              source={{ uri: brand.mobileImageUrl }}
                              style={styles.brandGridPhoneImg}
                              resizeMode="contain"
                              accessibilityLabel={`${brand.name} mobile`}
                            />
                          </View>
                        ) : brand.logoUrl ? (
                          <Image
                            source={{ uri: brand.logoUrl }}
                            style={styles.brandGridLogo}
                            resizeMode="contain"
                            accessibilityLabel={`${brand.name} logo`}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.brandGridLabel,
                              active && styles.brandChipTextActive,
                            ]}
                            numberOfLines={2}
                          >
                            {brand.name}
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                onPress={() => (onOpenBrands ?? onOpenCatalog)?.()}
                style={styles.brandSeeAllBtn}
              >
                <Text style={styles.brandSeeAllText}>See All</Text>
                <FontAwesome5 name="chevron-right" size={11} color={COLORS.primary} />
              </Pressable>
            </View>

            {/* 3. New Arrivals */}
            {filteredNewArrivals.length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleGroup}>
                    <Text style={styles.sectionTitle}>New Arrivals</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      onOpenSection
                        ? onOpenSection("new_arrivals", "New Arrivals")
                        : onOpenCatalog?.()
                    }
                  >
                    <Text style={styles.sectionAction}>View All ›</Text>
                  </Pressable>
                </View>
                <View style={styles.productGrid}>
                  {filteredNewArrivals
                    .slice(0, 4)
                    .map((product) => renderProductCard(product, "new"))}
                </View>
              </View>
            ) : null}

            {/* 3. Offer of the Day */}
            {(payload.offersOfTheDay?.length ?? 0) > 0 ? (
              <View style={styles.offerDaySection}>
                <View pointerEvents="none" style={styles.offerDayTopBand} />
                <View pointerEvents="none" style={styles.offerDayDecorArc} />
                <View style={styles.offerDayHeader}>
                  <View>
                    <Text style={styles.offerDayTitle}>Offer of the Day</Text>
                    <Text style={styles.offerDaySub}>
                      Limited-time price drops
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      onOpenSection
                        ? onOpenSection("offer_of_the_day", "Offer of the Day")
                        : onOpenCatalog?.()
                    }
                    style={styles.offerDayViewAllBtn}
                  >
                    <Text style={styles.offerDayViewAllText}>View All ›</Text>
                  </Pressable>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dealHorizontalList}
                >
                  {applyFilters(payload.offersOfTheDay ?? []).map((item) =>
                    renderSectionDealCard(item, "ootd", "offer")
                  )}
                </ScrollView>
              </View>
            ) : null}

            {/* 4. Best Sellers */}
            {filteredBestSellers.length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleGroup}>
                    <Text style={styles.sectionTitle}>Best Sellers</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      onOpenSection
                        ? onOpenSection("best_sellers", "Best Sellers")
                        : onOpenCatalog?.()
                    }
                  >
                    <Text style={styles.sectionAction}>View All ›</Text>
                  </Pressable>
                </View>
                <View style={styles.productGrid}>
                  {filteredBestSellers
                    .slice(0, 4)
                    .map((product) => renderProductCard(product, "best"))}
                </View>
              </View>
            ) : !loading ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No products found</Text>
                <Text style={styles.emptyText}>
                  Try clearing filters or add products in the Admin Panel.
                </Text>
              </View>
            ) : null}

            {/* Layer 3: Mid-Page Showcase Banner */}
            {midBanners.map((banner) => {
              const hasImg =
                banner.imageUrl &&
                (banner.imageUrl.startsWith("http") ||
                  banner.imageUrl.startsWith("data:image/"));
              return (
                <Pressable
                  key={banner.id}
                  onPress={() => handleBannerPress(banner)}
                  style={styles.midShowcaseBanner}
                >
                  {hasImg ? (
                    <Image
                      source={{ uri: banner.imageUrl! }}
                      style={styles.midShowcaseFullImage}
                      resizeMode="cover"
                      accessibilityLabel={banner.title}
                    />
                  ) : (
                    <View style={styles.midShowcaseCopy}>
                      <Text style={styles.midShowcaseBadge}>{banner.badge}</Text>
                      <Text style={styles.midShowcaseTitle}>{banner.title}</Text>
                      {banner.subtitle ? (
                        <Text style={styles.midShowcaseSub}>{banner.subtitle}</Text>
                      ) : null}
                    </View>
                  )}
                </Pressable>
              );
            })}

            {/* Layer 4: Spotlight Cards Slider */}
            {spotlightBanners.length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Featured Spotlights</Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                >
                  {spotlightBanners.map((banner) => {
                    const hasImg =
                      banner.imageUrl &&
                      (banner.imageUrl.startsWith("http") ||
                        banner.imageUrl.startsWith("data:image/"));
                    return (
                      <Pressable
                        key={banner.id}
                        onPress={() => handleBannerPress(banner)}
                        style={styles.spotlightCard}
                      >
                        {hasImg ? (
                          <Image
                            source={{ uri: banner.imageUrl! }}
                            style={styles.spotlightFullImage}
                            resizeMode="cover"
                            accessibilityLabel={banner.title}
                          />
                        ) : (
                          <View style={styles.spotlightBody}>
                            <Text style={styles.spotlightBadge}>{banner.badge}</Text>
                            <Text style={styles.spotlightTitle} numberOfLines={2}>
                              {banner.title}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Layer 5: Bottom Promo Banner */}
            {bottomBanners.map((banner) => {
              const hasImg =
                banner.imageUrl &&
                (banner.imageUrl.startsWith("http") ||
                  banner.imageUrl.startsWith("data:image/"));
              return (
                <Pressable
                  key={banner.id}
                  onPress={() => handleBannerPress(banner)}
                  style={styles.bottomPromoBanner}
                >
                  {hasImg ? (
                    <Image
                      source={{ uri: banner.imageUrl! }}
                      style={styles.bottomPromoFullImage}
                      resizeMode="cover"
                      accessibilityLabel={banner.title}
                    />
                  ) : (
                    <View style={styles.bottomPromoCopy}>
                      <Text style={styles.bottomPromoBadge}>{banner.badge}</Text>
                      <Text style={styles.bottomPromoTitle}>{banner.title}</Text>
                      {banner.subtitle ? (
                        <Text style={styles.bottomPromoSub}>
                          {banner.subtitle}
                        </Text>
                      ) : null}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    marginHorizontal: -16,
    marginTop: -16,
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  brandGroup: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandTextWrap: { flex: 1, minWidth: 0 },
  menuBtn: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  menuGlyph: { fontSize: 18, fontWeight: "700", color: "#FFFFFF" },
  headerLogo: { width: 34, height: 34, borderRadius: 8, backgroundColor: "#FFFFFF" },
  headerBrandTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.4,
    lineHeight: 20,
  },
  headerBrandSub: {
    fontSize: 9.5,
    fontWeight: "600",
    color: "#DBEAFE",
    letterSpacing: 1,
    lineHeight: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  deliveryBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(0,0,0,0.18)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  deliveryBarText: {
    flex: 1,
    fontSize: 12,
    color: "#DBEAFE",
  },
  deliveryBarBold: {
    fontWeight: "700",
    color: "#FFFFFF",
  },
  headerCatStrip: {
    gap: 14,
    paddingTop: 2,
    paddingBottom: 2,
    paddingHorizontal: 2,
  },
  headerCatItem: {
    alignItems: "center",
    gap: 4,
    minWidth: 54,
  },
  headerCatIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  headerCatIconBoxActive: {
    backgroundColor: "#FFFFFF",
  },
  headerCatImg: {
    width: 28,
    height: 28,
  },
  headerCatLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#DBEAFE",
  },
  headerCatLabelActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  headerCatUnderline: {
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
  },
  tierBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tierBadgeRetail: { backgroundColor: COLORS.primaryContainer },
  tierBadgeWholesale: { backgroundColor: COLORS.successContainer },
  tierRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  tierBadgeText: { fontSize: 11, fontWeight: "700" },
  tierBadgeTextRetail: { color: COLORS.onPrimaryContainer },
  tierBadgeTextWholesale: { color: COLORS.onSuccessContainer },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlyph: { fontSize: 19, color: COLORS.onSurface },
  countBadge: {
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
  countBadgeText: { fontSize: 9, fontWeight: "800", color: COLORS.onPrimary },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: { marginRight: 2 },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "500",
    color: COLORS.onSurface,
    paddingVertical: 0,
  },
  searchRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchDivider: {
    width: 1,
    height: 18,
    backgroundColor: "#E2E8F0",
  },
  clearBtn: { padding: 4 },
  clearBtnText: { fontSize: 13, color: COLORS.onSurfaceVariant },
  scanBtn: { padding: 4 },
  homeSuggestionsBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    marginTop: 4,
    overflow: "hidden",
  },
  homeSuggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  homeSuggestionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  homeSuggestionType: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
  },
  scanGlyph: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurfaceVariant,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 24 },
  noticeBanner: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 12,
    padding: 10,
  },
  noticeText: {
    color: COLORS.onWarningContainer,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  heroCarouselWrap: {
    gap: 8,
    marginHorizontal: -8,
    position: "relative",
  },
  heroBlueBackdrop: {
    position: "absolute",
    top: -14,
    left: -8,
    right: -8,
    bottom: 14,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 16,
    height: 168,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
  },
  heroCardFullImage: {
    padding: 0,
    borderRadius: 18,
    backgroundColor: "transparent",
    overflow: "hidden",
  },
  heroImageFill: {
    width: "100%",
    height: "100%",
    borderRadius: 18,
    overflow: "hidden",
  },
  heroContainImage: {
    width: "100%",
    height: "100%",
    borderRadius: 18,
  },
  heroBannerLoader: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  heroFullImage: {
    width: "100%",
    height: "100%",
    borderRadius: 18,
  },
  heroLeft: { flex: 1.15, gap: 6 },
  heroBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  heroBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 23,
  },
  heroSubtitle: {
    fontSize: 11.5,
    color: "#DBEAFE",
    lineHeight: 16,
  },
  heroCta: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 4,
  },
  heroCtaText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primary,
  },
  heroRight: {
    flex: 0.85,
    alignItems: "center",
    justifyContent: "center",
  },
  heroStageCircle: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  heroImage: { width: "100%", height: "100%", borderRadius: 12 },
  heroDotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.outlineVariant,
  },
  heroDotActive: { width: 18, backgroundColor: COLORS.primary },
  trustBar: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  trustItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  trustIcon: { fontSize: 15 },
  trustCopy: { flexShrink: 1, minWidth: 0 },
  trustTitle: { fontSize: 11, fontWeight: "700", color: COLORS.onSurface },
  trustSub: { fontSize: 9.5, color: COLORS.onSurfaceVariant },
  sectionBlock: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  sectionTitle: { ...TYPOGRAPHY.sectionTitle, color: COLORS.onSurface },
  sectionAction: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  emptyHint: { fontSize: 12, color: COLORS.onSurfaceVariant },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryTile: {
    alignItems: "center",
    gap: 5,
  },
  categoryImageWrap: {
    width: "100%",
    height: 70,
    borderRadius: 12,
    backgroundColor: "transparent",
    padding: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryImageWrapActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  categoryTileGlyph: { fontSize: 26, color: COLORS.onPrimaryContainer },
  categoryTileImage: { width: "96%", height: "96%" },
  categoryTileName: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
    minHeight: 30,
  },
  categoryTileNameActive: { color: COLORS.primary },
  skeletonFill: {
    backgroundColor: "#F1F5F9",
  },
  skeletonLineShort: {
    width: "65%",
    height: 11,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
  },
  skeletonLineLong: {
    width: "90%",
    height: 13,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    marginTop: 4,
  },
  brandGrid5: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  brandSeeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
  },
  brandSeeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  brandGridCard: {
    backgroundColor: "transparent",
    paddingVertical: 2,
    paddingHorizontal: 0,
    alignItems: "center",
  },
  brandGridLogoBox: {
    width: "100%",
    height: 98,
    alignItems: "center",
    justifyContent: "center",
  },
  brandGridCombo: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  brandGridMiniLogo: {
    width: "96%",
    height: 34,
  },
  brandGridPhoneImg: {
    width: "96%",
    height: 58,
  },
  brandGridLogo: {
    width: "96%",
    height: "100%",
  },
  brandGridInitial: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.primary,
  },
  brandGridLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#334155",
    textAlign: "center",
  },
  pillsRow: { gap: 8, paddingRight: 8 },
  brandChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: 96,
    height: 56,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  brandChipActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  brandChipLogo: { width: "100%", height: "100%" },
  brandChipText: { fontSize: 12.5, fontWeight: "700", color: COLORS.onSurface },
  brandChipTextActive: { color: COLORS.onPrimaryContainer },
  productTabsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  productTabsRow: { flexDirection: "row", gap: 14 },
  productTabBtn: {
    paddingBottom: 8,
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent",
  },
  productTabBtnActive: { borderBottomColor: COLORS.primary },
  productTabText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  productTabTextActive: { fontWeight: "800", color: COLORS.primary },
  horizontalList: { gap: 10, paddingRight: 8 },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  dealHorizontalList: {
    paddingHorizontal: 14,
    gap: 10,
  },
  dealHorizontalListPlain: {
    gap: 10,
  },
  dealGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 12,
  },
  productCard: {
    width: 158,
    backgroundColor: "transparent",
    borderRadius: 12,
    padding: 6,
    gap: 5,
  },
  productImageBox: {
    height: 96,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
    position: "relative",
  },
  productImage: { width: "84%", height: "100%" },
  productPlaceholder: { fontSize: 28 },
  wishlistHeartBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  wishlistHeartGlyph: { fontSize: 14, color: COLORS.onSurfaceVariant },
  wishlistHeartActive: { color: COLORS.error },
  productName: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.onSurface,
    minHeight: 36,
  },
  productSku: {
    fontSize: 10,
    color: COLORS.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  priceLine: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 2,
  },
  priceValue: {
    ...TYPOGRAPHY.price,
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  mrpText: {
    ...TYPOGRAPHY.meta,
    color: COLORS.onSurfaceVariant,
    textDecorationLine: "line-through",
    fontVariant: ["tabular-nums"],
  },
  discountBadge: {
    backgroundColor: COLORS.infoContainer,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  discountBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: COLORS.primary,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginTop: 4,
  },
  stockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stockBadgeOut: { backgroundColor: COLORS.errorContainer },
  stockBadgeText: { fontSize: 10, fontWeight: "700", color: COLORS.success },
  stockBadgeTextOut: { color: COLORS.error },
  cardActionGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  whatsappCardBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
  },
  addCartBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  cardStepper: {
    flexDirection: "row",
    alignItems: "center",
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 2,
  },
  cardStepperBtn: {
    paddingHorizontal: 7,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  cardStepperGlyph: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  cardStepperVal: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    minWidth: 16,
    textAlign: "center",
  },
  addCartBtnDisabled: { opacity: 0.4 },
  addCartGlyph: { fontSize: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  emptyText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  stripBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primaryContainer,
    padding: 10,
    gap: 10,
  },
  fullImageBannerCard: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    overflow: "hidden",
  },
  stripFullImage: { width: "100%", height: 76, borderRadius: 14 },
  midShowcaseFullImage: { width: "100%", height: 148 },
  spotlightFullImage: { width: "100%", height: 132 },
  bottomPromoFullImage: { width: "100%", height: 140 },
  stripBannerBody: { flex: 1, gap: 2 },
  stripBadge: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.warningContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  stripBadgeText: { fontSize: 9, fontWeight: "800", color: COLORS.warning },
  stripTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  stripSub: { fontSize: 11, color: COLORS.onSurfaceVariant },
  stripArrow: { fontSize: 20, fontWeight: "700", color: COLORS.primary },
  midShowcaseBanner: {
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: "hidden",
  },
  midShowcaseImage: { width: "100%", height: 120 },
  midShowcaseCopy: { padding: 12, gap: 3 },
  midShowcaseBadge: { fontSize: 10, fontWeight: "800", color: COLORS.primary },
  midShowcaseTitle: { fontSize: 15, fontWeight: "800", color: COLORS.onSurface },
  midShowcaseSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  spotlightCard: {
    width: 220,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: "hidden",
  },
  spotlightImage: { width: "100%", height: 100 },
  spotlightBody: { padding: 10, gap: 4 },
  spotlightBadge: { fontSize: 10, fontWeight: "700", color: COLORS.primary },
  spotlightTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  bottomPromoBanner: {
    borderRadius: 16,
    backgroundColor: COLORS.primaryContainer,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  bottomPromoImage: { width: "100%", height: 110 },
  bottomPromoCopy: { padding: 14, gap: 4 },
  bottomPromoBadge: { fontSize: 10, fontWeight: "800", color: COLORS.primary },
  bottomPromoTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.onPrimaryContainer,
  },
  bottomPromoSub: { fontSize: 12, color: COLORS.onPrimaryContainer },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  bottomTab: { flex: 1, alignItems: "center", gap: 2 },
  bottomTabGlyph: { fontSize: 18, color: COLORS.onSurfaceVariant },
  bottomTabGlyphActive: { color: COLORS.primary },
  bottomTabLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  bottomTabLabelActive: { color: COLORS.primary, fontWeight: "700" },
  flipkartDealsSection: {
    marginTop: 6,
    backgroundColor: "transparent",
    paddingVertical: 4,
  },
  flipkartDealsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  flipkartDealsTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  flipkartDealsSub: {
    fontSize: 11,
    color: "#475569",
    marginTop: 1,
  },
  flipkartViewAllBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  flipkartViewAllText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  flipkartDealCard: {
    width: 158,
    backgroundColor: "transparent",
    borderRadius: 12,
    padding: 6,
    gap: 6,
    justifyContent: "space-between",
  },
  offerDealCardBorder: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: "#E2C08D",
  },
  flipkartDealImgBox: {
    height: 112,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  flipkartOffBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: "#16A34A",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  flipkartOffBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  flipkartDealAddBtn: {
    marginTop: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  flipkartDealAddText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  offerDaySection: {
    marginTop: 4,
    backgroundColor: "#F5EDF8",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E9D5FF",
    paddingVertical: 14,
    overflow: "hidden",
    position: "relative",
  },
  offerDayTopBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 116,
    backgroundColor: "#4C1D57",
  },
  offerDayDecorArc: {
    position: "absolute",
    top: -42,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 14,
    borderColor: "rgba(253, 186, 116, 0.22)",
  },
  offerDayHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  offerDayTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  offerDaySub: {
    fontSize: 11,
    color: "#F3E8FF",
    marginTop: 1,
  },
  offerDayViewAllBtn: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  offerDayViewAllText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#4C1D57",
  },
  promoInnerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  promoSectionSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  newArrivalsSection: {
    marginTop: 4,
    backgroundColor: "#F5F3FF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DDD6FE",
    padding: 12,
    overflow: "hidden",
    position: "relative",
  },
  newArrivalsTopBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 82,
    backgroundColor: "#EDE9FE",
  },
  newArrivalsDecorCircle: {
    position: "absolute",
    top: -32,
    right: -24,
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "rgba(124, 58, 237, 0.08)",
  },
  newArrivalsViewAllBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  newArrivalsViewAllText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  bestSellersSection: {
    marginTop: 4,
    backgroundColor: "#FFF1F2",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#FECDD3",
    padding: 12,
    overflow: "hidden",
    position: "relative",
  },
  bestSellersTopBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 82,
    backgroundColor: "#FFE4E6",
  },
  bestSellersDecorCircle: {
    position: "absolute",
    top: -32,
    right: -24,
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "rgba(234, 88, 12, 0.08)",
  },
  bestSellersViewAllBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bestSellersViewAllText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  offerDayTag: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  offerDayTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  initialLoadingBox: {
    paddingVertical: 96,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  initialLoadingText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
});
