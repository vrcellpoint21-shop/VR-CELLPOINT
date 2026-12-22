import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType, canViewWholesalePrice } from "../../auth/services/auth";
import {
  HomeProductCard,
  formatINR,
  getApplicablePrice,
} from "../../home/services/home";
import { CatalogSortOption } from "../services/catalog";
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

export interface BrandFilterItem {
  id: string;
  name: string;
  brandType?: string;
  logoUrl?: string | null;
}

export interface MobileModelFilterItem {
  id: string;
  name: string;
  mobileBrandId: string;
  mobileBrandName: string;
}

export interface InlineSearchSuggestion {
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

export interface ProductFacets {
  brands: Array<{ name: string; count: number }>;
  categories: Array<{ id: string; name: string; count: number }>;
  models: Array<{
    id: string;
    name: string;
    mobileBrandName: string;
    count: number;
  }>;
  qualities: Array<{ value: string; count: number }>;
  productTypes: Array<{ value: string; count: number }>;
  frameTypes: Array<{ value: string; count: number }>;
  priceRange: { min: number; max: number };
  inStockCount: number;
  discountedCount: number;
  newArrivalCount: number;
  bestSellerCount: number;
}

interface CategoryBrowserScreenProps {
  customerType?: CustomerType;
  accessToken?: string;
  cartItems?: Array<{ product: HomeProductCard; quantity: number }>;
  wishlistedIds?: string[];
  cartCount?: number;
  initialCategoryId?: string;
  initialSubcategoryId?: string;
  initialSubcategoryName?: string;
  onBack: () => void;
  onSelectCategory?: (category: { id: string; name: string }) => void;
  onSelectProduct?: (product: HomeProductCard) => void;
  onAddToCart?: (product: HomeProductCard) => void;
  onUpdateCartQty?: (productId: string, nextQty: number) => void;
  onToggleWishlist?: (product: HomeProductCard) => void;
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
  onOpenNotifications?: () => void;
  onOpenWishlist?: () => void;
}

type PricePreset = "ALL" | "UNDER_500" | "500_2000" | "2000_5000" | "OVER_5000";

interface SavedCategoryNavState {
  sidebarTab: "categories" | "brands";
  expandedMainId: string | null;
  selectedSubId: string | null;
  selectedSubName: string | null;
  selectedSubIsCategoryNode: boolean;
  selectedBrands: string[];
  selectedModelId: string | null;
  selectedModelName: string | null;
  selectedQuality: string;
  selectedFrameType: "All" | "With Frame" | "Without Frame";
  selectedProductType: string;
  inStockOnly: boolean;
  hasDiscountOnly: boolean;
  isNewArrivalOnly: boolean;
  isBestSellerOnly: boolean;
  pricePreset: PricePreset;
  compatQuery: string;
  activeSearchQuery: string;
  sortBy: CatalogSortOption;
  viewMode: "grid" | "list";
}

let savedNavState: SavedCategoryNavState = {
  sidebarTab: "categories",
  expandedMainId: null,
  selectedSubId: null,
  selectedSubName: null,
  selectedSubIsCategoryNode: true,
  selectedBrands: [],
  selectedModelId: null,
  selectedModelName: null,
  selectedQuality: "All",
  selectedFrameType: "All",
  selectedProductType: "All",
  inStockOnly: false,
  hasDiscountOnly: false,
  isNewArrivalOnly: false,
  isBestSellerOnly: false,
  pricePreset: "ALL",
  compatQuery: "",
  activeSearchQuery: "",
  sortBy: "newest",
  viewMode: "grid",
};

const PRICE_RANGE_MAP: Record<
  PricePreset,
  { label: string; min?: number; max?: number }
> = {
  ALL: { label: "All Prices" },
  UNDER_500: { label: "Under ₹500", max: 500 },
  "500_2000": { label: "₹500 – ₹2,000", min: 500, max: 2000 },
  "2000_5000": { label: "₹2,000 – ₹5,000", min: 2000, max: 5000 },
  OVER_5000: { label: "Above ₹5,000", min: 5000 },
};

export function CategoryBrowserScreen({
  customerType = "B2C",
  accessToken,
  cartItems = [],
  wishlistedIds = [],
  cartCount = 0,
  initialCategoryId,
  initialSubcategoryId,
  initialSubcategoryName,
  onBack,
  onSelectProduct,
  onAddToCart,
  onUpdateCartQty,
  onToggleWishlist,
  onOpenCart,
  onOpenNotifications,
}: CategoryBrowserScreenProps) {
  const isB2B = canViewWholesalePrice(customerType);

  const [categories, setCategories] = useState<CategoryListItem[]>([]);
  const [brands, setBrands] = useState<BrandFilterItem[]>([]);
  const [mobileModels, setMobileModels] = useState<MobileModelFilterItem[]>([]);
  const [products, setProducts] = useState<HomeProductCard[]>([]);
  const [facets, setFacets] = useState<ProductFacets | null>(null);
  const [selectedFilterCategories, setSelectedFilterCategories] = useState<
    string[]
  >([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingCats, setLoadingCats] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [sidebarTab, setSidebarTab] = useState<"categories" | "brands">(
    savedNavState.sidebarTab
  );
  const [expandedMainId, setExpandedMainId] = useState<string | null>(
    initialCategoryId ?? savedNavState.expandedMainId
  );
  const [selectedSubId, setSelectedSubId] = useState<string | null>(
    initialSubcategoryId ??
    (initialCategoryId ? null : savedNavState.selectedSubId)
  );
  const [selectedSubName, setSelectedSubName] = useState<string | null>(
    initialSubcategoryName ??
    (initialCategoryId ? null : savedNavState.selectedSubName)
  );
  const [selectedSubIsCategoryNode, setSelectedSubIsCategoryNode] =
    useState<boolean>(
      initialCategoryId ? true : savedNavState.selectedSubIsCategoryNode
    );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    savedNavState.selectedBrands
  );
  const [selectedModelId, setSelectedModelId] = useState<string | null>(
    savedNavState.selectedModelId
  );
  const [selectedModelName, setSelectedModelName] = useState<string | null>(
    savedNavState.selectedModelName
  );
  const [selectedQuality, setSelectedQuality] = useState<string>(
    savedNavState.selectedQuality
  );
  const [selectedFrameType, setSelectedFrameType] = useState<
    "All" | "With Frame" | "Without Frame"
  >(savedNavState.selectedFrameType);
  const [selectedProductType, setSelectedProductType] = useState<string>(
    savedNavState.selectedProductType
  );
  const [inStockOnly, setInStockOnly] = useState<boolean>(
    savedNavState.inStockOnly
  );
  const [hasDiscountOnly, setHasDiscountOnly] = useState<boolean>(
    savedNavState.hasDiscountOnly
  );
  const [isNewArrivalOnly, setIsNewArrivalOnly] = useState<boolean>(
    savedNavState.isNewArrivalOnly
  );
  const [isBestSellerOnly, setIsBestSellerOnly] = useState<boolean>(
    savedNavState.isBestSellerOnly
  );
  const [pricePreset, setPricePreset] = useState<PricePreset>(
    savedNavState.pricePreset
  );
  const [compatQuery, setCompatQuery] = useState<string>(
    savedNavState.compatQuery
  );
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>("");
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const searchAnim = useRef(new Animated.Value(0)).current;
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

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
        setSearchInput("");
        setActiveSearchQuery("");
      }
    });
  };

  useEffect(() => {
    if (!searchBarOpen) return;
    const timer = setTimeout(() => {
      setActiveSearchQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, searchBarOpen]);
  const [sortBy, setSortBy] = useState<CatalogSortOption>(savedNavState.sortBy);
  const [viewMode, setViewMode] = useState<"grid" | "list">(
    savedNavState.viewMode
  );

  // Persist browsing state across navigation (e.g. ProductDetails -> Back)
  useEffect(() => {
    savedNavState = {
      sidebarTab,
      expandedMainId,
      selectedSubId,
      selectedSubName,
      selectedSubIsCategoryNode,
      selectedBrands,
      selectedModelId,
      selectedModelName,
      selectedQuality,
      selectedFrameType,
      selectedProductType,
      inStockOnly,
      hasDiscountOnly,
      isNewArrivalOnly,
      isBestSellerOnly,
      pricePreset,
      compatQuery,
      activeSearchQuery,
      sortBy,
      viewMode,
    };
  }, [
    sidebarTab,
    expandedMainId,
    selectedSubId,
    selectedSubName,
    selectedSubIsCategoryNode,
    selectedBrands,
    selectedModelId,
    selectedModelName,
    selectedQuality,
    selectedFrameType,
    selectedProductType,
    inStockOnly,
    hasDiscountOnly,
    isNewArrivalOnly,
    isBestSellerOnly,
    pricePreset,
    compatQuery,
    activeSearchQuery,
    sortBy,
    viewMode,
  ]);

  const loadCategories = useCallback(
    async (isRefresh = false, signal?: AbortSignal) => {
      const apiBase = getApiBaseUrl();
      if (!apiBase) {
        setLoadingCats(false);
        return;
      }
      if (!isRefresh) setLoadingCats(true);
      try {
        const res = await fetch(`${apiBase}/api/mobile/categories`, {
          headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : undefined,
          signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          categories?: CategoryListItem[];
          brands?: BrandFilterItem[];
          mobileBrands?: BrandFilterItem[];
          mobileModels?: MobileModelFilterItem[];
        };
        const loadedCats = Array.isArray(json.categories) ? json.categories : [];
        setCategories(loadedCats);
        setMobileModels(Array.isArray(json.mobileModels) ? json.mobileModels : []);

        // Merge spare part brands + mobile brands uniquely from database
        const mergedBrandsMap = new Map<string, BrandFilterItem>();
        for (const mb of json.mobileBrands ?? []) {
          const key = mb.name.trim().toLowerCase();
          if (!mergedBrandsMap.has(key)) {
            mergedBrandsMap.set(key, mb);
          }
        }
        for (const b of json.brands ?? []) {
          const key = b.name.trim().toLowerCase();
          if (!mergedBrandsMap.has(key)) {
            mergedBrandsMap.set(key, b);
          }
        }
        setBrands(Array.from(mergedBrandsMap.values()));

        // Default expand first main category if none selected yet
        setExpandedMainId((prev) => {
          if (prev && loadedCats.some((c) => c.id === prev)) return prev;
          return loadedCats[0]?.id ?? null;
        });
      } catch {
        // Keep current categories on transient error
      } finally {
        if (!signal?.aborted) setLoadingCats(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCategories(false, controller.signal);
    return () => controller.abort();
  }, [loadCategories]);

  const activeMainCategory = useMemo(
    () => categories.find((c) => c.id === expandedMainId) ?? null,
    [categories, expandedMainId]
  );

  const loadProducts = useCallback(
    async (
      options: { isRefresh?: boolean; nextPage?: number; append?: boolean } = {},
      signal?: AbortSignal
    ) => {
      const { isRefresh = false, nextPage = 1, append = false } = options;
      const apiBase = getApiBaseUrl();
      if (!apiBase) {
        setLoadingProducts(false);
        setRefreshing(false);
        setLoadingMore(false);
        return;
      }
      if (append) setLoadingMore(true);
      else if (isRefresh) setRefreshing(true);
      else setLoadingProducts(true);
      setErrorMsg(null);

      try {
        const params = new URLSearchParams();
        if (activeSearchQuery.trim()) {
          params.set("q", activeSearchQuery.trim());
          // Keep subcategory filter if user explicitly narrowed to one, otherwise search across catalog
          if (selectedSubId && selectedSubIsCategoryNode) {
            params.set("categoryId", selectedSubId);
          } else if (selectedSubName) {
            params.set("category", selectedSubName);
          }
        } else {
          if (selectedSubId && selectedSubIsCategoryNode) {
            params.set("categoryId", selectedSubId);
          } else if (selectedSubName) {
            params.set("category", selectedSubName);
          } else if (expandedMainId) {
            params.set("categoryId", expandedMainId);
          }
        }
        if (selectedBrands.length > 0) {
          params.set("brands", selectedBrands.join(","));
        }
        if (selectedModelId) {
          params.set("modelId", selectedModelId);
        }
        if (selectedFilterCategories.length > 0) {
          params.set("filterCategories", selectedFilterCategories.join(","));
        }
        if (selectedQuality && selectedQuality !== "All") {
          params.set("quality", selectedQuality);
        }
        if (selectedFrameType !== "All") {
          params.set("frameType", selectedFrameType);
        }
        if (selectedProductType && selectedProductType !== "All") {
          params.set("productType", selectedProductType);
        }
        if (inStockOnly) {
          params.set("inStock", "true");
        }
        if (hasDiscountOnly) {
          params.set("hasDiscount", "true");
        }
        if (isNewArrivalOnly) {
          params.set("isNewArrival", "true");
        }
        if (isBestSellerOnly) {
          params.set("isBestSeller", "true");
        }
        const range = PRICE_RANGE_MAP[pricePreset];
        if (range.min !== undefined) params.set("minPrice", String(range.min));
        if (range.max !== undefined) params.set("maxPrice", String(range.max));
        params.set("sort", sortBy);
        params.set("page", String(nextPage));
        params.set("limit", "40");

        const res = await fetch(
          `${apiBase}/api/mobile/products?${params.toString()}`,
          {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
            signal,
          }
        );
        const json = (await res.json()) as {
          products?: HomeProductCard[];
          facets?: ProductFacets;
          totalCount?: number;
          hasMore?: boolean;
          page?: number;
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(json.error ?? "Unable to load products.");
          return;
        }
        const incoming = Array.isArray(json.products) ? json.products : [];
        setProducts((prev) => (append ? [...prev, ...incoming] : incoming));
        if (json.facets && !append) {
          setFacets(json.facets);
        }
        setTotalCount(
          typeof json.totalCount === "number" ? json.totalCount : incoming.length
        );
        setHasMore(Boolean(json.hasMore));
        setPage(typeof json.page === "number" ? json.page : nextPage);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setErrorMsg("Unable to load products.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingProducts(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [
      accessToken,
      expandedMainId,
      selectedSubId,
      selectedSubName,
      selectedSubIsCategoryNode,
      selectedBrands,
      selectedModelId,
      selectedFilterCategories,
      selectedQuality,
      selectedFrameType,
      selectedProductType,
      inStockOnly,
      hasDiscountOnly,
      isNewArrivalOnly,
      isBestSellerOnly,
      pricePreset,
      compatQuery,
      activeSearchQuery,
      sortBy,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadProducts({ isRefresh: false, nextPage: 1, append: false }, controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  // Client-side compatibility / model search refinement
  const visibleProducts = useMemo(() => {
    const q = compatQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.compatibility.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    );
  }, [products, compatQuery]);

  // Quality options derived dynamically from context-aware DB facets
  const qualityOptions = useMemo(() => {
    if (facets && facets.qualities.length > 0) {
      return ["All", ...facets.qualities.map((q) => q.value)];
    }
    const set = new Set<string>();
    for (const p of products) {
      if (p.qualityGrade) set.add(p.qualityGrade);
    }
    return ["All", ...Array.from(set)];
  }, [facets, products]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cartItems]);

  const wishlistSet = useMemo(() => new Set(wishlistedIds), [wishlistedIds]);

  const handleToggleMainCategory = (cat: CategoryListItem) => {
    if (expandedMainId === cat.id) {
      // If a subcategory was selected, clicking the main header resets to "All <Main>"
      if (selectedSubId !== null) {
        setSelectedSubId(null);
        setSelectedSubName(null);
      } else {
        // Collapse if already viewing All <Main>
        setExpandedMainId(null);
      }
    } else {
      setExpandedMainId(cat.id);
      setSelectedSubId(null);
      setSelectedSubName(null);
      setSelectedSubIsCategoryNode(true);
    }
  };

  const handleSelectSubcategory = (sub: CategoryListSubcategory) => {
    setSelectedSubId(sub.id);
    setSelectedSubName(sub.name);
    setSelectedSubIsCategoryNode(sub.isCategoryNode);
  };

  const cycleSort = () => {
    setSortBy((prev) =>
      prev === "newest"
        ? "price_asc"
        : prev === "price_asc"
          ? "price_desc"
          : "newest"
    );
  };

  const cycleQuality = () => {
    const idx = qualityOptions.indexOf(selectedQuality);
    const next = qualityOptions[(idx + 1) % qualityOptions.length] ?? "All";
    setSelectedQuality(next);
  };

  // Context-aware mobile models from matching DB products
  const availableModels = useMemo(() => {
    if (facets && facets.models.length > 0) {
      return facets.models;
    }
    if (selectedBrands.length === 0) return [];
    const brandSet = new Set(selectedBrands.map((b) => b.toLowerCase()));
    return mobileModels
      .filter((m) => brandSet.has(m.mobileBrandName.toLowerCase()))
      .map((m) => ({
        id: m.id,
        name: m.name,
        mobileBrandName: m.mobileBrandName,
        count: 0,
      }));
  }, [facets, mobileModels, selectedBrands]);

  // Product types derived dynamically from context-aware DB facets
  const productTypeOptions = useMemo(() => {
    if (facets && facets.productTypes.length > 0) {
      return ["All", ...facets.productTypes.map((pt) => pt.value)];
    }
    const set = new Set<string>();
    for (const p of products) {
      if (p.productType) set.add(p.productType);
    }
    return ["All", ...Array.from(set)];
  }, [facets, products]);

  // Context-aware brands (hide if <= 1 brand in current context)
  const contextBrandOptions = useMemo(() => {
    if (facets) return facets.brands;
    return brands.map((b) => ({ name: b.name, count: 0 }));
  }, [facets, brands]);

  // Context-aware price presets overlapping actual product min/max prices
  const visiblePricePresets = useMemo(() => {
    const keys = Object.keys(PRICE_RANGE_MAP) as PricePreset[];
    if (!facets || facets.priceRange.max <= 0) return keys;
    const { min: fMin, max: fMax } = facets.priceRange;
    return keys.filter((k) => {
      if (k === "ALL") return true;
      const r = PRICE_RANGE_MAP[k];
      const rMin = r.min ?? 0;
      const rMax = r.max ?? Number.MAX_SAFE_INTEGER;
      return rMax >= fMin && rMin <= fMax;
    });
  }, [facets]);

  const toggleBrandFilter = (brandName: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brandName)
        ? prev.filter((b) => b !== brandName)
        : [...prev, brandName]
    );
    setSelectedModelId(null);
    setSelectedModelName(null);
  };

  const resetAllFilters = () => {
    setSelectedBrands([]);
    setSelectedModelId(null);
    setSelectedModelName(null);
    setSelectedFilterCategories([]);
    setSelectedQuality("All");
    setSelectedFrameType("All");
    setSelectedProductType("All");
    setInStockOnly(false);
    setHasDiscountOnly(false);
    setIsNewArrivalOnly(false);
    setIsBestSellerOnly(false);
    setPricePreset("ALL");
    setCompatQuery("");
    setSortBy("newest");
  };

  const activeFilterCount =
    selectedBrands.length +
    selectedFilterCategories.length +
    (selectedModelId ? 1 : 0) +
    (selectedQuality !== "All" ? 1 : 0) +
    (selectedFrameType !== "All" ? 1 : 0) +
    (selectedProductType !== "All" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (hasDiscountOnly ? 1 : 0) +
    (isNewArrivalOnly ? 1 : 0) +
    (isBestSellerOnly ? 1 : 0) +
    (pricePreset !== "ALL" ? 1 : 0) +
    (compatQuery.trim() ? 1 : 0);

  const renderProductCard = (item: HomeProductCard) => {
    const price = getApplicablePrice(item, customerType);
    const mrpVal = item.mrp && item.mrp > price ? item.mrp : null;
    const discountPct =
      mrpVal && price > 0
        ? Math.round(((mrpVal - price) / mrpVal) * 100)
        : null;
    const imgUrl = resolveMobileMediaUrl(item.imageUrl);
    const inCartQty = cartQtyMap.get(item.id) ?? 0;
    const isWishlisted = wishlistSet.has(item.id);
    const outOfStock = item.stockQty <= 0;

    return (
      <Pressable
        key={item.id}
        onPress={() => onSelectProduct?.(item)}
        style={styles.gridCard}
      >
        {/* Image Box */}
        <View style={styles.gridImageWrap}>
          {imgUrl ? (
            <Image
              source={{ uri: imgUrl }}
              style={styles.productImg}
              resizeMode="contain"
            />
          ) : (
            <FontAwesome5
              name="microchip"
              size={24}
              color={COLORS.outlineVariant}
            />
          )}
          {item.badgeText ? (
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText} numberOfLines={1}>
                {item.badgeText}
              </Text>
            </View>
          ) : null}
          {onToggleWishlist ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleWishlist(item);
              }}
              style={styles.heartBtn}
              hitSlop={6}
            >
              <FontAwesome5
                name="heart"
                solid={isWishlisted}
                size={12}
                color={isWishlisted ? "#E11D48" : "#64748B"}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Card Body */}
        <View style={styles.gridBody}>
          <Text style={styles.productName} numberOfLines={2}>
            {formatDisplayTitle(item.name)}
          </Text>

          <View style={styles.metaRow}>
            {item.qualityGrade ? (
              <View style={styles.qualityChip}>
                <Text style={styles.qualityChipText} numberOfLines={1}>
                  {item.qualityGrade}
                </Text>
              </View>
            ) : null}
            {item.productType ? (
              <View style={styles.typeChip}>
                <Text style={styles.typeChipText} numberOfLines={1}>
                  {item.productType}
                </Text>
              </View>
            ) : null}
            {item.frameType ? (
              <View style={styles.frameChip}>
                <Text style={styles.frameChipText} numberOfLines={1}>
                  {item.frameType}
                </Text>
              </View>
            ) : null}
          </View>

          {item.compatibility ? (
            <Text style={styles.compatText} numberOfLines={1}>
              {item.compatibility}
            </Text>
          ) : null}

          <View style={styles.priceRow}>
            <Text style={styles.priceText}>{formatINR(price)}</Text>
            {mrpVal ? (
              <Text style={styles.mrpText}>{formatINR(mrpVal)}</Text>
            ) : null}
            {discountPct ? (
              <Text style={styles.discountText}>{discountPct}% OFF</Text>
            ) : null}
          </View>

          <Text
            style={[
              styles.stockText,
              { color: outOfStock ? "#DC2626" : "#15803D" },
            ]}
          >
            {outOfStock ? "Out of Stock" : `In Stock (${item.stockQty})`}
          </Text>

          {/* Add to Cart / Qty Stepper */}
          <View style={styles.cartActionRow}>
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
                <FontAwesome5
                  name="shopping-cart"
                  size={10}
                  color="#FFFFFF"
                />
                <Text style={styles.addToCartText}>
                  {outOfStock ? "Unavailable" : "Add to Cart"}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Clean White Header */}
      <View style={styles.topHeader}>
        <Pressable
          onPress={onBack}
          style={styles.headerIconBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerBrandWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {formatDisplayTitle(activeMainCategory?.name) || "Categories"}
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {isB2B
              ? "B2B Wholesale Spare Parts"
              : "Mobile Spare Parts & Accessories"}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={toggleSearchBar}
            style={[
              styles.headerIconBtn,
              searchBarOpen && styles.headerIconBtnActive,
            ]}
            accessibilityLabel="Search"
          >
            <FontAwesome5
              name={searchBarOpen ? "times" : "search"}
              size={15}
              color={searchBarOpen ? COLORS.primary : COLORS.onSurface}
            />
          </Pressable>
          {onOpenNotifications ? (
            <Pressable
              onPress={onOpenNotifications}
              style={styles.headerIconBtn}
              accessibilityLabel="Notifications"
            >
              <FontAwesome5 name="bell" size={15} color={COLORS.onSurface} />
            </Pressable>
          ) : null}
          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.headerIconBtn}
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

      {/* Animated Search Bar (opens below header when search icon is tapped) */}
      <Animated.View
        pointerEvents={searchBarOpen ? "auto" : "none"}
        style={[
          styles.animatedSearchWrap,
          {
            height: searchAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 56],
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
          <FontAwesome5 name="search" size={13} color={COLORS.primary} />
          <TextInput
            ref={searchInputRef}
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={() => setActiveSearchQuery(searchInput.trim())}
            returnKeyType="search"
            placeholder="Search products, model or Product ID..."
            placeholderTextColor="#64748B"
            style={styles.animatedSearchInput}
          />
          {searchInput.length > 0 ? (
            <Pressable
              onPress={() => {
                setSearchInput("");
                setActiveSearchQuery("");
              }}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <FontAwesome5 name="times-circle" size={14} color="#64748B" />
            </Pressable>
          ) : null}
        </Animated.View>
      </Animated.View>

      {/* Split Pane: Left Sidebar + Right Product Grid */}
      <View style={styles.splitContainer}>
        {/* LEFT SIDEBAR */}
        <View style={styles.sidebar}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sidebarScrollContent}
          >
            {loadingCats && categories.length === 0 ? (
              <View style={styles.sidebarLoader}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            ) : activeMainCategory ? (
              <>
                {/* "All <Category>" item */}
                <View
                  style={[
                    styles.mainCatGroup,
                    selectedSubId === null && styles.mainCatGroupExpanded,
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      setSelectedSubId(null);
                      setSelectedSubName(null);
                      setSelectedSubIsCategoryNode(true);
                    }}
                    style={[
                      styles.mainCatHeader,
                      selectedSubId === null && styles.mainCatHeaderActive,
                    ]}
                  >
                    {resolveMobileMediaUrl(activeMainCategory.imageUrl) ? (
                      <Image
                        source={{
                          uri:
                            resolveMobileMediaUrl(activeMainCategory.imageUrl) ??
                            "",
                        }}
                        style={styles.sideThumb}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.sideThumbPlaceholder}>
                        <FontAwesome5
                          name="th-large"
                          size={18}
                          color={COLORS.primary}
                        />
                      </View>
                    )}
                    <Text
                      style={[
                        styles.mainCatName,
                        selectedSubId === null && styles.mainCatNameActive,
                      ]}
                      numberOfLines={2}
                    >
                      All {formatDisplayTitle(activeMainCategory.name.split("&")[0].trim())}
                    </Text>
                    {selectedSubId === null ? (
                      <View style={styles.subActiveUnderline} />
                    ) : null}
                  </Pressable>
                </View>

                {/* Subcategories of the selected category */}
                {activeMainCategory.subcategories.map((sub) => {
                  const subActive = selectedSubId === sub.id;
                  const subImg = resolveMobileMediaUrl(sub.imageUrl);
                  return (
                    <View
                      key={sub.id}
                      style={[
                        styles.mainCatGroup,
                        subActive && styles.mainCatGroupExpanded,
                      ]}
                    >
                      <Pressable
                        onPress={() => handleSelectSubcategory(sub)}
                        style={[
                          styles.mainCatHeader,
                          subActive && styles.mainCatHeaderActive,
                        ]}
                      >
                        {subImg ? (
                          <Image
                            source={{ uri: subImg }}
                            style={styles.sideThumb}
                            resizeMode="contain"
                          />
                        ) : (
                          <View style={styles.sideThumbPlaceholder}>
                            <FontAwesome5
                              name="microchip"
                              size={18}
                              color={subActive ? COLORS.primary : "#94A3B8"}
                            />
                          </View>
                        )}
                        <Text
                          style={[
                            styles.mainCatName,
                            subActive && styles.mainCatNameActive,
                          ]}
                          numberOfLines={2}
                        >
                          {formatDisplayTitle(sub.name)}
                        </Text>
                        {subActive ? (
                          <View style={styles.subActiveUnderline} />
                        ) : null}
                      </Pressable>

                      {/* Nested 3rd-level children if present */}
                      {sub.children?.map((child) => {
                        const childActive = selectedSubId === child.id;
                        return (
                          <Pressable
                            key={child.id}
                            onPress={() => handleSelectSubcategory(child)}
                            style={[
                              styles.nestedSubItem,
                              childActive && styles.subItemActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.nestedSubText,
                                childActive && styles.subItemTextActive,
                              ]}
                              numberOfLines={2}
                            >
                              • {formatDisplayTitle(child.name)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  );
                })}
              </>
            ) : null}
          </ScrollView>
        </View>

        {/* RIGHT PRODUCT SECTION */}
        <View style={styles.rightPane}>
          {/* Category Banner (when configured by Admin) */}
          {activeMainCategory?.bannerUrl ? (
            <View style={styles.catBannerWrap}>
              <Image
                source={{
                  uri:
                    resolveMobileMediaUrl(activeMainCategory.bannerUrl) ?? "",
                }}
                style={styles.catBannerImg}
                resizeMode="cover"
              />
            </View>
          ) : null}

          {/* Filter / Sort / Quality / Stock Controls */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterStripScroll}
            contentContainerStyle={styles.filterStripContent}
          >
            <Pressable
              onPress={() => setFilterModalOpen(true)}
              style={[
                styles.controlChip,
                activeFilterCount > 0 && styles.controlChipActive,
              ]}
            >
              <FontAwesome5
                name="sliders-h"
                size={11}
                color={activeFilterCount > 0 ? COLORS.primary : "#334155"}
              />
              <Text
                style={[
                  styles.controlChipText,
                  activeFilterCount > 0 && styles.controlChipTextActive,
                ]}
              >
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </Text>
            </Pressable>

            <Pressable onPress={cycleSort} style={styles.controlChip}>
              <Text style={styles.controlChipText}>
                Sort:{" "}
                {sortBy === "newest"
                  ? "Newest"
                  : sortBy === "price_asc"
                    ? "Low-High"
                    : "High-Low"}
              </Text>
              <FontAwesome5 name="caret-down" size={10} color="#475569" />
            </Pressable>

            {qualityOptions.length > 2 || selectedQuality !== "All" ? (
              <Pressable
                onPress={cycleQuality}
                style={[
                  styles.controlChip,
                  selectedQuality !== "All" && styles.controlChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.controlChipText,
                    selectedQuality !== "All" && styles.controlChipTextActive,
                  ]}
                >
                  Quality: {selectedQuality}
                </Text>
                <FontAwesome5 name="caret-down" size={10} color="#475569" />
              </Pressable>
            ) : null}

            {availableModels.length > 0 || selectedModelId ? (
              <Pressable
                onPress={() => setFilterModalOpen(true)}
                style={[
                  styles.controlChip,
                  selectedModelId && styles.controlChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.controlChipText,
                    selectedModelId && styles.controlChipTextActive,
                  ]}
                >
                  {selectedModelName ? `Model: ${selectedModelName}` : "Model"}
                </Text>
                <FontAwesome5 name="caret-down" size={10} color="#475569" />
              </Pressable>
            ) : null}

            {(facets?.frameTypes.length ?? 0) > 0 || selectedFrameType !== "All" ? (
              <Pressable
                onPress={() =>
                  setSelectedFrameType((prev) =>
                    prev === "All"
                      ? "With Frame"
                      : prev === "With Frame"
                        ? "Without Frame"
                        : "All"
                  )
                }
                style={[
                  styles.controlChip,
                  selectedFrameType !== "All" && styles.controlChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.controlChipText,
                    selectedFrameType !== "All" && styles.controlChipTextActive,
                  ]}
                >
                  {selectedFrameType === "All" ? "Frame" : selectedFrameType}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => setInStockOnly((v) => !v)}
              style={[
                styles.controlChip,
                inStockOnly && styles.controlChipActive,
              ]}
            >
              <Text
                style={[
                  styles.controlChipText,
                  inStockOnly && styles.controlChipTextActive,
                ]}
              >
                In Stock
              </Text>
            </Pressable>
          </ScrollView>

          {/* Product Count Bar */}
          <View style={styles.countBar}>
            <Text style={styles.countText}>
              {compatQuery.trim() ? visibleProducts.length : totalCount}{" "}
              {(compatQuery.trim() ? visibleProducts.length : totalCount) === 1
                ? "Product"
                : "Products"}
            </Text>
          </View>

          {/* Products List / Grid */}
          <ScrollView
            style={styles.productsScroll}
            contentContainerStyle={styles.productsScrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadCategories(true);
                  void loadProducts({ isRefresh: true, nextPage: 1, append: false });
                }}
                tintColor={COLORS.primary}
              />
            }
          >
            {loadingProducts && visibleProducts.length === 0 ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.stateText}>Loading matching parts...</Text>
              </View>
            ) : errorMsg ? (
              <View style={styles.centerState}>
                <Text style={styles.errorText}>{errorMsg}</Text>
                <Pressable
                  onPress={() =>
                    void loadProducts({ isRefresh: false, nextPage: 1, append: false })
                  }
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>Retry</Text>
                </Pressable>
              </View>
            ) : visibleProducts.length === 0 ? (
              <View style={styles.centerState}>
                <FontAwesome5 name="box-open" size={28} color="#94A3B8" />
                <Text style={styles.emptyTitle}>No matching products</Text>
                <Text style={styles.stateText}>
                  Try another subcategory, brand, or clear active filters.
                </Text>
                {activeFilterCount > 0 ? (
                  <Pressable onPress={resetAllFilters} style={styles.retryBtn}>
                    <Text style={styles.retryBtnText}>Clear Filters</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <>
                <View style={styles.gridContainer}>
                  {visibleProducts.map(renderProductCard)}
                </View>
                {hasMore ? (
                  <Pressable
                    disabled={loadingMore}
                    onPress={() =>
                      void loadProducts({
                        isRefresh: false,
                        nextPage: page + 1,
                        append: true,
                      })
                    }
                    style={styles.loadMoreBtn}
                  >
                    <Text style={styles.loadMoreText}>
                      {loadingMore ? "Loading..." : "Load More Products"}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Filters Modal (Price, Quality, Availability, Compatibility) */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFilterModalOpen(false)}
        >
          <Pressable
            style={styles.modalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter &amp; Sort</Text>
              <Pressable onPress={resetAllFilters}>
                <Text style={styles.resetText}>Reset All</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.modalLabel}>Sort By</Text>
              <View style={styles.modalChipWrap}>
                {(
                  [
                    { key: "newest", label: "Newest First" },
                    { key: "price_asc", label: "Price: Low to High" },
                    { key: "price_desc", label: "Price: High to Low" },
                  ] as const
                ).map((opt) => {
                  const active = sortBy === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setSortBy(opt.key)}
                      style={[
                        styles.modalChip,
                        active && styles.modalChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalChipText,
                          active && styles.modalChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {contextBrandOptions.length > 0 || selectedBrands.length > 0 ? (
                <>
                  <Text style={styles.modalLabel}>Brand</Text>
                  <View style={styles.modalChipWrap}>
                    <Pressable
                      onPress={() => {
                        setSelectedBrands([]);
                        setSelectedModelId(null);
                        setSelectedModelName(null);
                      }}
                      style={[
                        styles.modalChip,
                        selectedBrands.length === 0 && styles.modalChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalChipText,
                          selectedBrands.length === 0 && styles.modalChipTextActive,
                        ]}
                      >
                        All Brands
                      </Text>
                    </Pressable>
                    {contextBrandOptions.map((b) => {
                      const active = selectedBrands.includes(b.name);
                      return (
                        <Pressable
                          key={b.name}
                          onPress={() => toggleBrandFilter(b.name)}
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {b.name}
                            {b.count > 0 ? ` (${b.count})` : ""}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={styles.modalLabel}>Compatibility / Model Search</Text>
              <TextInput
                value={compatQuery}
                onChangeText={setCompatQuery}
                placeholder="e.g. A34 5G, Note 12 Pro, iPhone 14..."
                placeholderTextColor="#94A3B8"
                style={styles.modalInput}
              />

              {availableModels.length > 0 ? (
                <>
                  <Text style={styles.modalLabel}>Mobile Model</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.modalChipWrap}
                  >
                    <Pressable
                      onPress={() => {
                        setSelectedModelId(null);
                        setSelectedModelName(null);
                      }}
                      style={[
                        styles.modalChip,
                        !selectedModelId && styles.modalChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalChipText,
                          !selectedModelId && styles.modalChipTextActive,
                        ]}
                      >
                        All Models
                      </Text>
                    </Pressable>
                    {availableModels.map((m) => {
                      const active = selectedModelId === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => {
                            if (active) {
                              setSelectedModelId(null);
                              setSelectedModelName(null);
                            } else {
                              setSelectedModelId(m.id);
                              setSelectedModelName(m.name);
                            }
                          }}
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {m.mobileBrandName} {m.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              ) : null}

              {facets && facets.categories.length > 1 ? (
                <>
                  <Text style={styles.modalLabel}>Category</Text>
                  <View style={styles.modalChipWrap}>
                    {facets.categories.map((catOpt) => {
                      const active = selectedFilterCategories.includes(catOpt.id);
                      return (
                        <Pressable
                          key={catOpt.id}
                          onPress={() =>
                            setSelectedFilterCategories((prev) =>
                              prev.includes(catOpt.id)
                                ? prev.filter((id) => id !== catOpt.id)
                                : [...prev, catOpt.id]
                            )
                          }
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {formatDisplayTitle(catOpt.name)} ({catOpt.count})
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {(facets?.frameTypes.length ?? 0) > 0 ||
                selectedFrameType !== "All" ? (
                <>
                  <Text style={styles.modalLabel}>Frame Availability</Text>
                  <View style={styles.modalChipWrap}>
                    {(["All", "With Frame", "Without Frame"] as const).map(
                      (ft) => {
                        const active = selectedFrameType === ft;
                        return (
                          <Pressable
                            key={ft}
                            onPress={() => setSelectedFrameType(ft)}
                            style={[
                              styles.modalChip,
                              active && styles.modalChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.modalChipText,
                                active && styles.modalChipTextActive,
                              ]}
                            >
                              {ft}
                            </Text>
                          </Pressable>
                        );
                      }
                    )}
                  </View>
                </>
              ) : null}

              {productTypeOptions.length > 2 || selectedProductType !== "All" ? (
                <>
                  <Text style={styles.modalLabel}>Product Type</Text>
                  <View style={styles.modalChipWrap}>
                    {productTypeOptions.map((pt) => {
                      const active = selectedProductType === pt;
                      return (
                        <Pressable
                          key={pt}
                          onPress={() => setSelectedProductType(pt)}
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {pt}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {visiblePricePresets.length > 1 ? (
                <>
                  <Text style={styles.modalLabel}>Price Range</Text>
                  <View style={styles.modalChipWrap}>
                    {visiblePricePresets.map((key) => {
                      const active = pricePreset === key;
                      return (
                        <Pressable
                          key={key}
                          onPress={() => setPricePreset(key)}
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {PRICE_RANGE_MAP[key].label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {qualityOptions.length > 2 || selectedQuality !== "All" ? (
                <>
                  <Text style={styles.modalLabel}>Quality</Text>
                  <View style={styles.modalChipWrap}>
                    {qualityOptions.map((qOpt) => {
                      const active = selectedQuality === qOpt;
                      return (
                        <Pressable
                          key={qOpt}
                          onPress={() => setSelectedQuality(qOpt)}
                          style={[
                            styles.modalChip,
                            active && styles.modalChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalChipText,
                              active && styles.modalChipTextActive,
                            ]}
                          >
                            {qOpt}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {((facets?.discountedCount ?? 1) > 0 ||
                (facets?.newArrivalCount ?? 1) > 0 ||
                (facets?.bestSellerCount ?? 1) > 0) ? (
                <>
                  <Text style={styles.modalLabel}>Quick Highlights</Text>
                  <View style={styles.modalChipWrap}>
                    {(facets?.discountedCount ?? 1) > 0 || hasDiscountOnly ? (
                      <Pressable
                        onPress={() => setHasDiscountOnly((v) => !v)}
                        style={[
                          styles.modalChip,
                          hasDiscountOnly && styles.modalChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalChipText,
                            hasDiscountOnly && styles.modalChipTextActive,
                          ]}
                        >
                          Discounted
                          {facets ? ` (${facets.discountedCount})` : ""}
                        </Text>
                      </Pressable>
                    ) : null}
                    {(facets?.newArrivalCount ?? 1) > 0 || isNewArrivalOnly ? (
                      <Pressable
                        onPress={() => setIsNewArrivalOnly((v) => !v)}
                        style={[
                          styles.modalChip,
                          isNewArrivalOnly && styles.modalChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalChipText,
                            isNewArrivalOnly && styles.modalChipTextActive,
                          ]}
                        >
                          New Arrivals
                          {facets ? ` (${facets.newArrivalCount})` : ""}
                        </Text>
                      </Pressable>
                    ) : null}
                    {(facets?.bestSellerCount ?? 1) > 0 || isBestSellerOnly ? (
                      <Pressable
                        onPress={() => setIsBestSellerOnly((v) => !v)}
                        style={[
                          styles.modalChip,
                          isBestSellerOnly && styles.modalChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalChipText,
                            isBestSellerOnly && styles.modalChipTextActive,
                          ]}
                        >
                          Bestsellers
                          {facets ? ` (${facets.bestSellerCount})` : ""}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </>
              ) : null}

              <Pressable
                onPress={() => setInStockOnly((v) => !v)}
                style={styles.availabilityToggle}
              >
                <Text style={styles.modalLabel}>
                  In Stock Only{facets ? ` (${facets.inStockCount})` : ""}
                </Text>
                <View
                  style={[
                    styles.switchTrack,
                    inStockOnly && styles.switchTrackOn,
                  ]}
                >
                  <View
                    style={[
                      styles.switchThumb,
                      inStockOnly && styles.switchThumbOn,
                    ]}
                  />
                </View>
              </Pressable>
            </ScrollView>

            <Pressable
              onPress={() => setFilterModalOpen(false)}
              style={styles.applyBtn}
            >
              <Text style={styles.applyBtnText}>
                Apply Filters ({totalCount}{" "}
                {totalCount === 1 ? "Product" : "Products"})
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  headerIconBtnActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  animatedSearchWrap: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    justifyContent: "center",
    overflow: "hidden",
    borderBottomColor: "#E2E8F0",
  },
  animatedSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 10,
    gap: 8,
  },
  animatedSearchInput: {
    flex: 1,
    fontSize: 13,
    color: "#0F172A",
    paddingVertical: 0,
  },
  headerBrandWrap: {
    flex: 1,
  },
  headerTitle: {
    ...TYPOGRAPHY.pageTitle,
    color: COLORS.onSurface,
  },
  headerSub: {
    color: COLORS.onSurfaceVariant,
    fontSize: 10,
    fontWeight: "500",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: "#EC4899",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  contextBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 10,
  },
  contextThumb: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "transparent",
  },
  contextThumbPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  contextTextWrap: {
    flex: 1,
  },
  contextTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  contextSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  splitContainer: {
    flex: 1,
    flexDirection: "row",
  },
  sidebar: {
    width: 86,
    backgroundColor: "#FFFFFF",
    borderRightWidth: 1,
    borderRightColor: "#E2E8F0",
  },
  sidebarTabs: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sidebarTabBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
    backgroundColor: "#F1F5F9",
  },
  sidebarTabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  sidebarTabText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#475569",
  },
  sidebarTabTextActive: {
    color: "#FFFFFF",
  },
  sidebarScrollContent: {
    paddingBottom: 24,
  },
  sidebarLoader: {
    paddingVertical: 24,
    alignItems: "center",
  },
  mainCatGroup: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  mainCatGroupExpanded: {
    backgroundColor: "transparent",
  },
  mainCatHeader: {
    flexDirection: "column",
    alignItems: "center",
    paddingHorizontal: 4,
    paddingVertical: 8,
    gap: 4,
  },
  mainCatHeaderActive: {
    backgroundColor: "transparent",
  },
  subActiveUnderline: {
    width: 30,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    marginTop: 2,
  },
  sideThumb: {
    width: 34,
    height: 34,
    borderRadius: 7,
    backgroundColor: "transparent",
  },
  sideThumbPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 7,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  mainCatName: {
    ...TYPOGRAPHY.categoryLabel,
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    color: "#334155",
  },
  mainCatNameActive: {
    color: COLORS.onPrimaryContainer,
    fontWeight: "700",
  },
  subListWrap: {
    paddingLeft: 4,
    paddingRight: 4,
    paddingBottom: 8,
    gap: 4,
  },
  subItem: {
    flexDirection: "column",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  subItemActive: {
    backgroundColor: "transparent",
  },
  subThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
  },
  subThumbPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  subAllIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  subDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#94A3B8",
    marginHorizontal: 4,
  },
  subItemText: {
    fontSize: 10.5,
    fontWeight: "500",
    color: "#475569",
    lineHeight: 13,
    textAlign: "center",
  },
  subItemTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  nestedSubItem: {
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 4,
    borderRadius: 5,
  },
  nestedSubText: {
    fontSize: 10,
    color: "#64748B",
  },
  brandSideItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 6,
  },
  brandSideText: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  rightPane: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  brandStripScroll: {
    flexGrow: 0,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  brandStripContent: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 6,
    alignItems: "center",
  },
  brandChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
  },
  brandChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainer,
  },
  brandChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  brandChipTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  filterStripScroll: {
    flexGrow: 0,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  filterStripContent: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
    alignItems: "center",
  },
  controlChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  controlChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainer,
  },
  controlChipText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#334155",
  },
  controlChipTextActive: {
    color: COLORS.primary,
  },
  countBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  viewToggleGroup: {
    flexDirection: "row",
    gap: 4,
  },
  viewToggleBtn: {
    width: 26,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  viewToggleBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  productsScroll: {
    flex: 1,
  },
  productsScrollContent: {
    paddingHorizontal: 8,
    paddingBottom: 24,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  listContainer: {
    gap: 8,
  },
  gridCard: {
    width: "48.8%",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 8,
    justifyContent: "space-between",
  },
  listCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 8,
    gap: 8,
  },
  gridImageWrap: {
    height: 102,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  listImageWrap: {
    width: 84,
    height: 84,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  productImg: {
    width: "100%",
    height: "100%",
  },
  badgePill: {
    position: "absolute",
    top: 4,
    left: 4,
    backgroundColor: "#DC2626",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  badgePillText: {
    ...TYPOGRAPHY.badge,
    fontSize: 9.5,
    lineHeight: 12,
    color: "#FFFFFF",
  },
  heartBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFFFFFEE",
    alignItems: "center",
    justifyContent: "center",
  },
  gridBody: {
    marginTop: 6,
    gap: 3,
  },
  listBody: {
    flex: 1,
    gap: 3,
  },
  productName: {
    ...TYPOGRAPHY.cardTitle,
    fontSize: 12.5,
    lineHeight: 16.5,
    color: "#0F172A",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 1,
  },
  qualityChip: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  qualityChipText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#166534",
  },
  typeChip: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  typeChipText: {
    fontSize: 9,
    fontWeight: "600",
    color: COLORS.primary,
  },
  compatText: {
    fontSize: 9.5,
    color: "#64748B",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 2,
  },
  priceText: {
    ...TYPOGRAPHY.price,
    fontSize: 14.5,
    lineHeight: 18,
    color: "#0F172A",
  },
  mrpText: {
    fontSize: 10,
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
  discountText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#16A34A",
  },
  b2bTierHint: {
    fontSize: 9.5,
    fontWeight: "600",
    color: COLORS.primary,
  },
  stockText: {
    fontSize: 9.5,
    fontWeight: "600",
  },
  cartActionRow: {
    marginTop: 4,
  },
  addToCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingVertical: 6,
  },
  addToCartDisabled: {
    backgroundColor: "#94A3B8",
  },
  addToCartText: {
    ...TYPOGRAPHY.button,
    fontSize: 11.5,
    lineHeight: 15,
    color: "#FFFFFF",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  stepperBtn: {
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  stepperBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primary,
  },
  stepperQty: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
  },
  centerState: {
    paddingVertical: 40,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  stateText: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
  },
  errorText: {
    fontSize: 12,
    color: "#DC2626",
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    gap: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  resetText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12.5,
    color: "#0F172A",
  },
  modalChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  modalChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
  },
  modalChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  modalChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#334155",
  },
  modalChipTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  availabilityToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  switchTrack: {
    width: 42,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#CBD5E1",
    padding: 2,
    justifyContent: "center",
  },
  switchTrackOn: {
    backgroundColor: COLORS.primary,
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
  },
  switchThumbOn: {
    alignSelf: "flex-end",
  },
  applyBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  applyBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  modalScroll: {
    maxHeight: 420,
  },
  modalScrollContent: {
    gap: 10,
    paddingBottom: 6,
  },
  catBannerWrap: {
    paddingHorizontal: 8,
    paddingTop: 6,
    backgroundColor: "#FFFFFF",
  },
  catBannerImg: {
    width: "100%",
    height: 76,
    borderRadius: 10,
  },
  frameChip: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  frameChipText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#334155",
  },
  loadMoreBtn: {
    marginTop: 12,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loadMoreText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  inlineSearchWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    zIndex: 30,
  },
  inlineSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  inlineSearchBoxActive: {
    borderWidth: 1.5,
    borderColor: COLORS.lightPurple,
  },
  inlineSearchInput: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.onSurface,
    paddingVertical: 0,
  },
  suggDropdown: {
    marginTop: 4,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    maxHeight: 260,
    shadowColor: COLORS.onPrimaryContainer,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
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
  suggEmptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
  },
  suggEmptyText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
  },
  suggRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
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
  suggHighlight: {
    fontWeight: "800",
    color: COLORS.primary,
  },
  suggSub: {
    fontSize: 10.5,
    color: COLORS.onSurfaceVariant,
  },
  searchResultBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    gap: 8,
  },
  searchResultText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  searchClearLink: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
