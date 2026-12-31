import { Component, ErrorInfo, ReactNode, useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Alert, Animated, BackHandler, Easing, Linking, Pressable, Text, TextInput, View } from "react-native";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { FloatingCartBar } from "./src/shared/components/FloatingCartBar";
import { MobileUser } from "./src/features/auth/services/auth";
import { getApiBaseUrl } from "./src/shared/api/client";
import { B2BApplicationSummary } from "./src/features/b2b/services/b2b";
import { CartItem, OrderConfirmationSummary } from "./src/features/cart/services/cart";
import { SavedAddress } from "./src/features/catalog/services/catalog";
import { HomeProductCard } from "./src/features/home/services/home";
import {
  AccountSettingsState,
  DEFAULT_ACCOUNT_SETTINGS,
  clearMobileSession,
  loadAccountSettings,
  loadMobileSession,
  refreshMobileAccessToken,
  saveAccountSettings,
  saveMobileSession,
} from "./src/shared/api/session";
import { AccountSettingsScreen } from "./src/features/profile/screens/AccountSettingsScreen";
import { AddEditAddressScreen } from "./src/features/profile/screens/AddEditAddressScreen";
import { AdditionalInformationRequestScreen } from "./src/features/b2b/screens/AdditionalInformationRequestScreen";
import { B2BApplicationPreviewScreen } from "./src/features/b2b/screens/B2BApplicationPreviewScreen";
import { B2BApplicationStatusScreen } from "./src/features/b2b/screens/B2BApplicationStatusScreen";
import { B2BApplicationSubmissionSuccessScreen } from "./src/features/b2b/screens/B2BApplicationSubmissionSuccessScreen";
import { B2BApprovedRejectedScreen } from "./src/features/b2b/screens/B2BApprovedRejectedScreen";
import { B2BBulkQuoteRequestScreen } from "./src/features/b2b/screens/B2BBulkQuoteRequestScreen";
import { B2BCreditLedgerScreen } from "./src/features/b2b/screens/B2BCreditLedgerScreen";
import { B2BCreditLimitRequestScreen } from "./src/features/b2b/screens/B2BCreditLimitRequestScreen";
import { B2BGSTInvoicesScreen } from "./src/features/b2b/screens/B2BGSTInvoicesScreen";
import { B2BQuickOrderScreen } from "./src/features/b2b/screens/B2BQuickOrderScreen";
import { B2BRegistrationScreen } from "./src/features/b2b/screens/B2BRegistrationScreen";
import { BusinessAddressScreen } from "./src/features/b2b/screens/BusinessAddressScreen";
import { BusinessProfileScreen } from "./src/features/b2b/screens/BusinessProfileScreen";
import { CancelOrderScreen } from "./src/features/orders/screens/CancelOrderScreen";
import { CartScreen } from "./src/features/cart/screens/CartScreen";
import { BottomNavBar, BottomNavTabKey } from "./src/shared/components/BottomNavBar";
import { CategoriesScreen } from "./src/features/catalog/screens/CategoriesScreen";
import { CategoryBrowserScreen } from "./src/features/catalog/screens/CategoryBrowserScreen";
import { CatalogScreen } from "./src/features/catalog/screens/CatalogScreen";
import { CheckoutScreen } from "./src/features/cart/screens/CheckoutScreen";
import { CouponPromosScreen } from "./src/features/profile/screens/CouponPromosScreen";
import { DeliveryLocationSelectionScreen } from "./src/features/profile/screens/DeliveryLocationSelectionScreen";
import { EditProfileScreen } from "./src/features/profile/screens/EditProfileScreen";
import { FAQScreen } from "./src/features/support/screens/FAQScreen";
import { ForgotPasswordScreen } from "./src/features/auth/screens/ForgotPasswordScreen";
import { GSTINDetailsScreen } from "./src/features/b2b/screens/GSTINDetailsScreen";
import { HelpSupportScreen } from "./src/features/support/screens/HelpSupportScreen";
import { HomeScreen, HomeSectionFilterKey, clearHomeCache, getCachedHomeProducts, getCachedSupportPhone, prefetchHomeFeed } from "./src/features/home/screens/HomeScreen";
import { LoginScreen } from "./src/features/auth/screens/LoginScreen";
import { LogoutConfirmationScreen } from "./src/features/auth/screens/LogoutConfirmationScreen";
import {
  MobileNotificationItem,
  NotificationsScreen,
} from "./src/features/profile/screens/NotificationsScreen";
import { OrderConfirmationScreen } from "./src/features/cart/screens/OrderConfirmationScreen";
import { OrdersScreen } from "./src/features/orders/screens/OrdersScreen";
import { OrderTrackingScreen } from "./src/features/orders/screens/OrderTrackingScreen";
import { PANDetailsScreen } from "./src/features/b2b/screens/PANDetailsScreen";
import { PaymentProcessingScreen } from "./src/features/cart/screens/PaymentProcessingScreen";
import { PaymentStatusScreen } from "./src/features/cart/screens/PaymentStatusScreen";
import { PreferencesScreen } from "./src/features/profile/screens/PreferencesScreen";
import { ProductDetailsScreen } from "./src/features/catalog/screens/ProductDetailsScreen";
import { ProductImageGalleryScreen } from "./src/features/catalog/screens/ProductImageGalleryScreen";
import { ProductListingScreen } from "./src/features/catalog/screens/ProductListingScreen";
import { ProductReviewsScreen } from "./src/features/catalog/screens/ProductReviewsScreen";
import { ProfileScreen } from "./src/features/profile/screens/ProfileScreen";
import { RecentSearchesScreen } from "./src/features/search/screens/RecentSearchesScreen";
import { RefundStatusScreen } from "./src/features/orders/screens/RefundStatusScreen";
import { RegisterScreen } from "./src/features/auth/screens/RegisterScreen";
import { ReturnRequestScreen } from "./src/features/orders/screens/ReturnRequestScreen";
import { ReturnRequestStatusScreen } from "./src/features/orders/screens/ReturnRequestStatusScreen";
import { SavedAddressesScreen } from "./src/features/profile/screens/SavedAddressesScreen";
import { SearchByBrandScreen } from "./src/features/search/screens/SearchByBrandScreen";
import { SearchByModelScreen } from "./src/features/search/screens/SearchByModelScreen";
import { SearchBySKUScreen } from "./src/features/search/screens/SearchBySKUScreen";
import {
  SearchFilters,
  SearchFiltersScreen,
} from "./src/features/search/screens/SearchFiltersScreen";
import { SearchResultsScreen } from "./src/features/search/screens/SearchResultsScreen";
import { SearchScreen } from "./src/features/search/screens/SearchScreen";
import { SearchSuggestionsScreen } from "./src/features/search/screens/SearchSuggestionsScreen";
import { SplashScreen } from "./src/features/auth/screens/SplashScreen";
import { TermsPrivacyWarrantyScreen } from "./src/features/support/screens/TermsPrivacyWarrantyScreen";
import { UploadBusinessDocumentsScreen } from "./src/features/b2b/screens/UploadBusinessDocumentsScreen";
import { WalletStoreCreditsScreen } from "./src/features/profile/screens/WalletStoreCreditsScreen";
import { WishlistScreen } from "./src/features/catalog/screens/WishlistScreen";

type ScreenState =
  | "splash"
  | "login"
  | "forgot_password"
  | "register"
  | "b2b_register"
  | "b2b_status"
  | "b2b_quick_order"
  | "b2b_credit_ledger"
  | "b2b_gst_invoices"
  | "b2b_bulk_quote"
  | "b2b_credit_limit"
  | "b2b_approved_rejected"
  | "b2b_additional_info"
  | "b2b_business_profile"
  | "b2b_business_address"
  | "b2b_gstin_details"
  | "b2b_pan_details"
  | "b2b_upload_docs"
  | "b2b_preview"
  | "b2b_submit_success"
  | "home"
  | "categories"
  | "category_browser"
  | "catalog"
  | "search"
  | "search_results"
  | "search_suggestions"
  | "search_filters"
  | "search_by_brand"
  | "search_by_model"
  | "search_by_sku"
  | "recent_searches"
  | "product_listing"
  | "product_details"
  | "product_gallery"
  | "product_reviews"
  | "wishlist"
  | "profile"
  | "edit_profile"
  | "account_settings"
  | "saved_addresses"
  | "add_edit_address"
  | "delivery_location"
  | "wallet_credits"
  | "coupon_promos"
  | "help_support"
  | "faq"
  | "terms_warranty"
  | "preferences"
  | "notifications"
  | "cart"
  | "checkout"
  | "payment_processing"
  | "payment_status"
  | "order_confirmation"
  | "orders"
  | "order_tracking"
  | "cancel_order"
  | "return_request"
  | "return_status"
  | "refund_status";

const ROOT_EXIT_SCREENS = new Set<ScreenState>([
  "home",
  "login",
  "splash",
]);

const SKIP_HISTORY_FROM = new Set<ScreenState>([
  "splash",
]);

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Unexpected render error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AppErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            justifyContent: "center",
            alignItems: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              padding: 22,
              alignItems: "center",
              gap: 12,
              width: "100%",
              maxWidth: 340,
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: "700", color: "#0F172A" }}>
              Screen Recovery
            </Text>
            <Text style={{ fontSize: 13, color: "#64748B", textAlign: "center" }}>
              {this.state.message}
            </Text>
            <Pressable
              onPress={() => this.setState({ hasError: false, message: "" })}
              style={{
                backgroundColor: "#0038D8",
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                Reload Screen
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;
    const textWithDefaults = Text as unknown as {
      defaultProps?: { style?: unknown };
    };
    const inputWithDefaults = TextInput as unknown as {
      defaultProps?: { style?: unknown };
    };
    textWithDefaults.defaultProps = textWithDefaults.defaultProps || {};
    textWithDefaults.defaultProps.style = [
      { fontFamily: "Inter_400Regular" },
      textWithDefaults.defaultProps.style,
    ];
    inputWithDefaults.defaultProps = inputWithDefaults.defaultProps || {};
    inputWithDefaults.defaultProps.style = [
      { fontFamily: "Inter_400Regular" },
      inputWithDefaults.defaultProps.style,
    ];
  }, [fontsLoaded]);

  const [nav, setNav] = useState<{
    current: ScreenState;
    history: ScreenState[];
  }>({ current: "splash", history: [] });

  const screen = nav.current;

  const setScreen = (next: ScreenState) => {
    setNav((prev) => {
      if (prev.current === next) return prev;
      const shouldPush =
        !SKIP_HISTORY_FROM.has(prev.current) &&
        prev.history[prev.history.length - 1] !== prev.current;
      return {
        current: next,
        history: shouldPush
          ? [...prev.history.slice(-19), prev.current]
          : prev.history,
      };
    });
  };

  const resetScreen = (next: ScreenState) => {
    setNav({ current: next, history: [] });
  };

  const [currentUser, setCurrentUser] = useState<MobileUser | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const goBack = () => {
    setNav((prev) => {
      if (prev.history.length > 0) {
        const nextHistory = prev.history.slice(0, -1);
        const target = prev.history[prev.history.length - 1];
        return { current: target, history: nextHistory };
      }
      return { current: currentUser ? "home" : "login", history: [] };
    });
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (showLogoutConfirm) {
        setShowLogoutConfirm(false);
        return true;
      }
      if (ROOT_EXIT_SCREENS.has(screen)) {
        return false;
      }
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [screen, currentUser, showLogoutConfirm]);
  const [accessToken, setAccessToken] = useState<string>("");
  const [b2bSummary, setB2bSummary] = useState<B2BApplicationSummary | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<HomeProductCard[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<HomeProductCard | null>(null);
  const [selectedCatalogCategory, setSelectedCatalogCategory] = useState<{
    id?: string;
    name: string;
  } | null>(null);
  const [selectedCatalogSection, setSelectedCatalogSection] = useState<{
    key: HomeSectionFilterKey;
    title: string;
  } | null>(null);
  const [selectedModelBrand, setSelectedModelBrand] = useState<string | undefined>(
    undefined
  );
  const [selectedCategoryBrowserTarget, setSelectedCategoryBrowserTarget] =
    useState<{
      mainId: string;
      subId?: string;
      subName?: string;
    } | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [lastOrder, setLastOrder] = useState<OrderConfirmationSummary | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderConfirmationSummary | null>(null);
  const [orders, setOrders] = useState<OrderConfirmationSummary[]>([]);
  const [notifications, setNotifications] = useState<MobileNotificationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<HomeProductCard[]>([]);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    brands: [],
    categories: [],
    grades: [],
    inStockOnly: false,
    sortBy: "relevance",
  });
  const [searchLoading, setSearchLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>(undefined);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [recentlyViewed, setRecentlyViewed] = useState<HomeProductCard[]>([]);
  const [accountSettings, setAccountSettings] = useState<AccountSettingsState>(
    DEFAULT_ACCOUNT_SETTINGS
  );
  const [productReviews, setProductReviews] = useState<
    Array<{
      id: string;
      userName: string;
      rating: number;
      date: string;
      comment: string;
      verified: boolean;
    }>
  >([]);
  const [productAverageRating, setProductAverageRating] = useState(0);
  const [productTotalReviews, setProductTotalReviews] = useState(0);

  useEffect(() => {
    void loadAccountSettings().then((loaded) => {
      setAccountSettings(loaded);
    });
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const waitingOnB2B =
      (screen === "b2b_status" && b2bSummary?.status !== "APPROVED") ||
      (screen === "home" && currentUser?.customerType === "B2B_APPLICANT");
    if (!waitingOnB2B) return;

    const interval = setInterval(() => {
      void hydrateAuthenticatedState(accessToken);
    }, 4000);
    return () => clearInterval(interval);
  }, [screen, accessToken, b2bSummary?.status, currentUser?.customerType]);

  useEffect(() => {
    if (!selectedProduct) return;
    setRecentlyViewed((prev) =>
      [selectedProduct, ...prev.filter((x) => x.id !== selectedProduct.id)].slice(0, 10)
    );
  }, [selectedProduct]);

  const apiBase = getApiBaseUrl();

  useEffect(() => {
    if (screen !== "product_reviews" || !selectedProduct || !apiBase) return;
    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    void fetch(`${apiBase}/api/mobile/products/${selectedProduct.id}/reviews`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setProductReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setProductAverageRating(Number(data.averageRating ?? 0));
        setProductTotalReviews(Number(data.totalReviews ?? 0));
      })
      .catch(() => {
        // Keep current state on transient network errors
      })
      .finally(() => {
        clearTimeout(timeoutId);
      });
    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [screen, selectedProduct, apiBase]);

  const saveNewAddressToDb = (addr: SavedAddress) => {
    setAddresses((prev) =>
      addr.isDefault
        ? [...prev.map((a) => ({ ...a, isDefault: false })), addr]
        : [...prev, addr]
    );
    if (apiBase && accessToken) {
      void fetch(`${apiBase}/api/mobile/profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(addr),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const json = (await res.json()) as { address?: { id?: string } };
          if (json.address?.id) {
            setAddresses((prev) =>
              prev.map((a) =>
                a.id === addr.id ? { ...a, id: json.address!.id! } : a
              )
            );
          }
        })
        .catch(() => undefined);
    }
  };

  const setDefaultAddressInDb = (addressId: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === addressId }))
    );
    if (apiBase && accessToken && !addressId.startsWith("addr-")) {
      void fetch(`${apiBase}/api/mobile/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ addressId, isDefault: true }),
      }).catch(() => undefined);
    }
  };

  const deleteAddressFromDb = (addressId: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    if (apiBase && accessToken && !addressId.startsWith("addr-")) {
      void fetch(
        `${apiBase}/api/mobile/profile?addressId=${encodeURIComponent(addressId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      ).catch(() => undefined);
    }
  };

  const hydrateAuthenticatedState = async (token: string) => {
    if (!apiBase || !token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [cartRes, wishRes, notifRes, profRes, b2bRes, ordersRes] =
      await Promise.allSettled([
        fetch(`${apiBase}/api/mobile/cart`, { headers }),
        fetch(`${apiBase}/api/mobile/wishlist`, { headers }),
        fetch(`${apiBase}/api/mobile/notifications`, { headers }),
        fetch(`${apiBase}/api/mobile/profile`, { headers }),
        fetch(`${apiBase}/api/b2b/status`, { headers }),
        fetch(`${apiBase}/api/orders`, { headers }),
      ]);

    if (cartRes.status === "fulfilled" && cartRes.value.ok) {
      const json = (await cartRes.value.json()) as { items?: CartItem[] };
      if (json.items) setCartItems(json.items);
    }
    if (wishRes.status === "fulfilled" && wishRes.value.ok) {
      const json = (await wishRes.value.json()) as { items?: HomeProductCard[] };
      if (json.items) setWishlistItems(json.items);
    }
    if (notifRes.status === "fulfilled" && notifRes.value.ok) {
      const json = (await notifRes.value.json()) as {
        notifications?: MobileNotificationItem[];
      };
      if (json.notifications) setNotifications(json.notifications);
    }
    let nextCustomerType: MobileUser["customerType"] | undefined;
    let nextBusinessName: string | undefined;

    if (profRes.status === "fulfilled" && profRes.value.ok) {
      const json = (await profRes.value.json()) as {
        profile?: {
          customerType?: MobileUser["customerType"];
          fullName?: string;
          email?: string;
          addresses?: SavedAddress[];
          b2bApplication?: { businessName?: string; status?: string } | null;
        };
        addresses?: SavedAddress[];
      };
      const loadedAddresses = json.profile?.addresses ?? json.addresses;
      if (loadedAddresses) setAddresses(loadedAddresses);
      if (json.profile?.customerType) {
        nextCustomerType = json.profile.customerType;
      }
      if (json.profile?.b2bApplication?.businessName) {
        nextBusinessName = json.profile.b2bApplication.businessName;
      }
    }
    if (b2bRes.status === "fulfilled" && b2bRes.value.ok) {
      const json = (await b2bRes.value.json()) as {
        application?: B2BApplicationSummary | null;
      };
      if (json.application !== undefined) {
        setB2bSummary(json.application);
        if (json.application?.status === "APPROVED") {
          nextCustomerType = "APPROVED_B2B";
        }
        if (json.application?.businessName) {
          nextBusinessName = json.application.businessName;
        }
      }
    }

    if (nextCustomerType || nextBusinessName) {
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const resolvedType = nextCustomerType ?? prev.customerType;
        const resolvedBiz = nextBusinessName ?? prev.businessName;
        if (
          resolvedType === prev.customerType &&
          resolvedBiz === prev.businessName
        ) {
          return prev;
        }
        clearHomeCache();
        prefetchHomeFeed(token);
        const updatedUser: MobileUser = {
          ...prev,
          customerType: resolvedType,
          businessName: resolvedBiz,
        };
        void loadMobileSession().then((saved) => {
          if (saved) {
            void saveMobileSession({ ...saved, user: updatedUser });
          }
        });
        return updatedUser;
      });
    }
    if (ordersRes.status === "fulfilled" && ordersRes.value.ok) {
      const json = (await ordersRes.value.json()) as {
        orders?: Array<{
          orderNumber: string;
          status?: string;
          paymentStatus: string;
          paymentMethod?: string;
          shippingAddress?: OrderConfirmationSummary["shippingAddress"];
          itemCount: number;
          totalAmount?: number;
          totals?: OrderConfirmationSummary["totals"];
          createdAt?: string;
          statusHistory?: OrderConfirmationSummary["statusHistory"];
        }>;
      };
      if (json.orders) {
        setOrders(
          json.orders.map((o) => {
            const totalAmount = o.totals?.totalAmount ?? o.totalAmount ?? 0;
            return {
              orderNumber: o.orderNumber,
              status: o.status,
              paymentStatus: o.paymentStatus,
              paymentMethod: o.paymentMethod ?? "CASHFREE",
              shippingAddress: o.shippingAddress ?? {
                recipientName: "",
                phone: "",
                line1: "",
                city: "",
                state: "",
                postalCode: "",
              },
              itemCount: o.itemCount,
              previewImageUrl: (o as { previewImageUrl?: string }).previewImageUrl,
              previewTitle: (o as { previewTitle?: string }).previewTitle,
              createdAt: o.createdAt,
              statusHistory: o.statusHistory,
              totals: o.totals ?? {
                subtotal: totalAmount,
                discountAmount: 0,
                taxAmount: 0,
                shippingCharge: 0,
                totalAmount,
              },
            };
          })
        );
      }
    }
  };

  const openFreshSearch = () => {
    setSearchQuery("");
    setScreen("search");
  };

  const runProductSearch = async (query: string) => {
    setSearchQuery(query);
    if (!apiBase) return;
    setSearchLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      const res = await fetch(
        `${apiBase}/api/mobile/products?q=${encodeURIComponent(query)}`,
        { headers, signal: controller.signal }
      );
      if (res.ok) {
        const json = (await res.json()) as { products?: HomeProductCard[] };
        setSearchResults(json.products ?? []);
      }
    } catch {
      // Ignore abort/network errors; user can retry search
    } finally {
      clearTimeout(timeoutId);
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    if (screen !== "splash") return;
    let active = true;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 900));
    void (async () => {
      const [saved] = await Promise.all([loadMobileSession(), minDelay]);
      if (!active) return;
      if (saved?.user) {
        setCurrentUser(saved.user);
        const token = saved.accessToken ?? "";
        setAccessToken(token);
        prefetchHomeFeed(token, saved.user.customerType);
        const initialHydrate = hydrateAuthenticatedState(token)
          .then(() => true)
          .catch(() => false);
        if (apiBase) {
          void refreshMobileAccessToken(apiBase).then(async (fresh) => {
            if (fresh && active) {
              setAccessToken(fresh);
              const alreadyHydrated = await initialHydrate;
              if (!alreadyHydrated && active) {
                void hydrateAuthenticatedState(fresh);
              }
            }
          });
        }
        resetScreen("home");
      } else {
        resetScreen("login");
      }
    })();
    return () => {
      active = false;
    };
  }, [screen]);

  const handleLoginSuccess = (
    user: MobileUser,
    tokens?: { accessToken: string; refreshToken: string }
  ) => {
    setCurrentUser(user);
    const nextAccess = tokens?.accessToken ?? "";
    const nextRefresh = tokens?.refreshToken ?? "";
    setAccessToken(nextAccess);
    prefetchHomeFeed(nextAccess, user.customerType);
    void saveMobileSession({
      accessToken: nextAccess,
      refreshToken: nextRefresh,
      user,
    });
    void hydrateAuthenticatedState(nextAccess);
    resetScreen("home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAccessToken("");
    setCartItems([]);
    setWishlistItems([]);
    void clearMobileSession();
    resetScreen("login");
  };

  const handleAddToCart = (product: HomeProductCard, quantity = 1) => {
    const existing = cartItems.find((i) => i.product.id === product.id);
    const nextQty = existing ? existing.quantity + quantity : quantity;
    setCartItems((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: found.quantity + quantity }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
    if (apiBase && accessToken) {
      void fetch(`${apiBase}/api/mobile/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ productId: product.id, quantity: nextQty }),
      });
    }
  };

  const handleUpdateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
      if (apiBase && accessToken) {
        void fetch(
          `${apiBase}/api/mobile/cart?productId=${encodeURIComponent(productId)}`,
          { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
        );
      }
      return;
    }
    setCartItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, quantity: nextQty } : i
      )
    );
    if (apiBase && accessToken) {
      void fetch(`${apiBase}/api/mobile/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ productId, quantity: nextQty }),
      });
    }
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
    if (apiBase && accessToken) {
      void fetch(
        `${apiBase}/api/mobile/cart?productId=${encodeURIComponent(productId)}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
      );
    }
  };

  const handleToggleWishlist = (product: HomeProductCard) => {
    const exists = wishlistItems.some((i) => i.id === product.id);
    setWishlistItems((prev) =>
      exists ? prev.filter((i) => i.id !== product.id) : [...prev, product]
    );
    if (apiBase && accessToken) {
      if (exists) {
        void fetch(
          `${apiBase}/api/mobile/wishlist?productId=${encodeURIComponent(product.id)}`,
          { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
        );
      } else {
        void fetch(`${apiBase}/api/mobile/wishlist`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ productId: product.id }),
        });
      }
    }
  };

  const HIDE_BOTTOM_NAV_SCREENS = new Set<ScreenState>([
    "splash",
    "login",
    "forgot_password",
    "register",
    "b2b_register",
    "product_details",
    "cart",
    "checkout",
    "payment_processing",
    "payment_status",
    "order_confirmation",
    "cancel_order",
    "return_request",
  ]);

  const showBottomNav = Boolean(currentUser) && !HIDE_BOTTOM_NAV_SCREENS.has(screen);

  const activeBottomTab: BottomNavTabKey =
    screen === "categories" || screen === "catalog" || screen === "product_listing"
      ? "categories"
      : screen === "search" ||
        screen === "search_results" ||
        screen === "search_suggestions" ||
        screen === "search_filters" ||
        screen === "search_by_brand" ||
        screen === "search_by_model" ||
        screen === "search_by_sku" ||
        screen === "recent_searches"
      ? "search"
      : screen === "orders" ||
        screen === "order_tracking" ||
        screen === "return_status" ||
        screen === "refund_status"
      ? "orders"
      : screen === "profile" ||
        screen === "wishlist" ||
        screen === "edit_profile" ||
        screen === "account_settings" ||
        screen === "saved_addresses" ||
        screen === "add_edit_address" ||
        screen === "delivery_location" ||
        screen === "wallet_credits" ||
        screen === "coupon_promos" ||
        screen === "help_support" ||
        screen === "faq" ||
        screen === "terms_warranty" ||
        screen === "preferences" ||
        screen === "notifications" ||
        screen.startsWith("b2b_")
      ? "profile"
      : "home";

  const TAB_ORDER: Record<BottomNavTabKey, number> = {
    home: 0,
    categories: 1,
    search: 2,
    orders: 3,
    profile: 4,
  };
  const prevTabRef = useRef<BottomNavTabKey>(activeBottomTab);
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const screenSlideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const prevIdx = TAB_ORDER[prevTabRef.current];
    const nextIdx = TAB_ORDER[activeBottomTab];
    const direction = nextIdx >= prevIdx ? 1 : -1;
    prevTabRef.current = activeBottomTab;

    screenFadeAnim.setValue(0.75);
    screenSlideAnim.setValue(direction * 14);
    Animated.parallel([
      Animated.timing(screenFadeAnim, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(screenSlideAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeBottomTab, screen, screenFadeAnim, screenSlideAnim]);

  const handleBottomTabPress = (tab: BottomNavTabKey) => {
    if (tab === "home") {
      resetScreen("home");
      return;
    }
    if (tab === "categories") {
      setScreen("categories");
      return;
    }
    if (tab === "search") {
      openFreshSearch();
      return;
    }
    if (tab === "orders") {
      setScreen("orders");
      return;
    }
    if (tab === "profile") {
      setScreen("profile");
    }
  };

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <AppErrorBoundary>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
      <Animated.View
        style={{
          flex: 1,
          opacity: screenFadeAnim,
          transform: [{ translateX: screenSlideAnim }],
        }}
      >
      {screen === "splash" && <SplashScreen />}
      {screen === "login" && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onPressForgotPassword={() => setScreen("forgot_password")}
          onPressRegister={(mode) => {
            if (mode === "B2B") {
              setScreen("b2b_register");
            } else {
              setScreen("register");
            }
          }}
        />
      )}
      {screen === "forgot_password" && (
        <ForgotPasswordScreen onBack={goBack} />
      )}
      {screen === "register" && (
        <RegisterScreen
          onBack={goBack}
          onRegistered={handleLoginSuccess}
          onSwitchToB2B={() => setScreen("b2b_register")}
        />
      )}
      {screen === "b2b_register" && (
        <B2BRegistrationScreen
          accessToken={accessToken}
          onBack={goBack}
          onSubmitted={(summary) => {
            setB2bSummary(summary);
            setCurrentUser((prev) =>
              prev
                ? {
                    ...prev,
                    customerType: "B2B_APPLICANT",
                    businessName: summary.businessName,
                  }
                : {
                    id: `b2b-${summary.referenceCode}`,
                    fullName: summary.businessName,
                    email: "",
                    mobileNumber: "",
                    customerType: "B2B_APPLICANT",
                    businessName: summary.businessName,
                  }
            );
            resetScreen("b2b_status");
          }}
        />
      )}
      {screen === "b2b_status" && b2bSummary && (
        <B2BApplicationStatusScreen
          application={b2bSummary}
          onBrowseRetail={() => resetScreen("home")}
          onUpdateDocuments={() => setScreen("b2b_register")}
        />
      )}
      {screen === "home" && currentUser && (() => {
        const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
        const deliveryLabel = defaultAddr
          ? `${defaultAddr.label || "Home"} · ${defaultAddr.city}`
          : "Select Delivery Location";
        return (
        <HomeScreen
          user={currentUser}
          accessToken={accessToken}
          deliveryLocationLabel={deliveryLabel}
          onOpenDeliveryLocation={() => setScreen("delivery_location")}
          onLogout={handleLogout}
          onOpenCart={() => setScreen("cart")}
          onOpenOrders={() => setScreen("orders")}
          onOpenCatalog={() => {
            setSelectedCatalogCategory(null);
            setSelectedCatalogSection(null);
            setScreen("catalog");
          }}
          onOpenSection={(sectionKey, sectionTitle) => {
            setSelectedCatalogCategory(null);
            setSelectedCatalogSection({ key: sectionKey, title: sectionTitle });
            setScreen("catalog");
          }}
          onOpenCategories={() => setScreen("categories")}
          onOpenBrands={() => setScreen("search_by_brand")}
          onSelectBrandForModel={(brandName) => {
            setSelectedModelBrand(brandName);
            setScreen("search_by_model");
          }}
          onOpenCategory={(cat) => {
            setSelectedCategoryBrowserTarget({
              mainId: cat.id,
            });
            setScreen("category_browser");
          }}
          onOpenWishlist={() => setScreen("wishlist")}
          onOpenProfile={() => setScreen("profile")}
          onOpenSearchFilters={() => setScreen("search_filters")}
          onOpenSearch={(q) => {
            if (q && q.trim()) {
              const trimmed = q.trim();
              void runProductSearch(trimmed);
              setRecentSearches((prev) =>
                [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 8)
              );
              setScreen("search_results");
            } else {
              openFreshSearch();
            }
          }}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onToggleWishlist={handleToggleWishlist}
          wishlistedIds={wishlistItems.map((i) => i.id)}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          cartItems={cartItems}
          onUpdateCartQty={handleUpdateCartQty}
          cartCountOverride={cartItems.reduce((s, i) => s + i.quantity, 0)}
          wishlistCountOverride={wishlistItems.length}
        />
        );
      })()}
      {screen === "categories" && (() => {
        const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
        const pickupLabel = defaultAddr
          ? `${defaultAddr.city} - ${defaultAddr.postalCode}`
          : "VR CELL POINT";
        return (
          <CategoriesScreen
            customerType={currentUser?.customerType ?? "B2C"}
            accessToken={accessToken}
            cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
            cartItems={cartItems}
            pickupLabel={pickupLabel}
            onBack={goBack}
            onOpenSearch={openFreshSearch}
            onOpenSkuSearch={() => setScreen("search_by_sku")}
            onOpenDeliveryLocation={() => setScreen("delivery_location")}
            onOpenCart={() => setScreen("cart")}
            onOpenNotifications={() => setScreen("notifications")}
            onOpenWishlist={() => setScreen("wishlist")}
            onSelectProduct={(p) => {
              setSelectedProduct(p);
              setScreen("product_details");
            }}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onUpdateCartQty={handleUpdateCartQty}
            onSelectCategory={(cat) => {
              setSelectedCategoryBrowserTarget({
                mainId: cat.id,
                subId: cat.subId,
                subName: cat.subName,
              });
              setScreen("category_browser");
            }}
          />
        );
      })()}
      {screen === "category_browser" && (
        <CategoryBrowserScreen
          customerType={currentUser?.customerType ?? "B2C"}
          accessToken={accessToken}
          cartItems={cartItems}
          wishlistedIds={wishlistItems.map((i) => i.id)}
          cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
          initialCategoryId={selectedCategoryBrowserTarget?.mainId}
          initialSubcategoryId={selectedCategoryBrowserTarget?.subId}
          initialSubcategoryName={selectedCategoryBrowserTarget?.subName}
          onBack={goBack}
          onOpenSearch={openFreshSearch}
          onOpenCart={() => setScreen("cart")}
          onOpenNotifications={() => setScreen("notifications")}
          onOpenWishlist={() => setScreen("wishlist")}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onUpdateCartQty={handleUpdateCartQty}
          onToggleWishlist={handleToggleWishlist}
        />
      )}
      {screen === "catalog" && currentUser && (
        <CatalogScreen
          customerType={currentUser.customerType}
          supportPhone={getCachedSupportPhone()}
          businessName={b2bSummary?.businessName || currentUser.businessName || currentUser.fullName}
          accessToken={accessToken}
          initialCategory={selectedCatalogCategory?.name ?? "All Parts"}
          initialCategoryId={selectedCatalogCategory?.id}
          initialSection={selectedCatalogSection?.key}
          initialSectionTitle={selectedCatalogSection?.title}
          cartItems={cartItems}
          onBack={goBack}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onUpdateCartQty={handleUpdateCartQty}
          onOpenCart={() => setScreen("cart")}
        />
      )}
      {screen === "product_details" && currentUser && selectedProduct && (() => {
        const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
        const deliveryLabel = defaultAddr
          ? `${defaultAddr.city} - ${defaultAddr.postalCode}`
          : "Select delivery address";
        const allCached = getCachedHomeProducts().filter((p) => p.id !== selectedProduct.id);
        const sameCategory = allCached.filter(
          (p) =>
            p.category === selectedProduct.category ||
            p.brand === selectedProduct.brand
        );
        const others = allCached.filter(
          (p) =>
            p.category !== selectedProduct.category &&
            p.brand !== selectedProduct.brand
        );
        const suggested = [...sameCategory, ...others].slice(0, 8);

        return (
          <ProductDetailsScreen
            key={selectedProduct.id}
            product={selectedProduct}
            customerType={currentUser.customerType}
            supportPhone={getCachedSupportPhone()}
            businessName={b2bSummary?.businessName || currentUser.businessName || currentUser.fullName}
            isWishlisted={wishlistItems.some((i) => i.id === selectedProduct.id)}
            cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
            cartQuantity={cartItems.find((i) => i.product.id === selectedProduct.id)?.quantity ?? 0}
            deliveryLocationLabel={deliveryLabel}
            suggestedProducts={suggested}
            wishlistedIds={wishlistItems.map((i) => i.id)}
            onBack={goBack}
            onOpenSearch={openFreshSearch}
            onOpenCart={() => setScreen("cart")}
            onOpenWishlist={() => setScreen("wishlist")}
            onOpenGallery={() => setScreen("product_gallery")}
            onOpenReviews={() => setScreen("product_reviews")}
            onOpenOffers={() => setScreen("coupon_promos")}
            onChangeLocation={() => setScreen("saved_addresses")}
            onSelectSuggested={(p) => setSelectedProduct(p)}
            onOpenSuggestedAll={() => {
              setSelectedCatalogSection(null);
              setSelectedCatalogCategory(null);
              setScreen("catalog");
            }}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p, qty) => {
              handleAddToCart(p, qty);
            }}
            onUpdateCartQty={handleUpdateCartQty}
            onBuyNow={(p, qty) => {
              handleAddToCart(p, qty);
              setScreen("checkout");
            }}
          />
        );
      })()}
      {screen === "wishlist" && currentUser && (
        <WishlistScreen
          items={wishlistItems}
          customerType={currentUser.customerType}
          onBack={goBack}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          onRemove={(id) => {
            setWishlistItems((prev) => prev.filter((i) => i.id !== id));
            if (apiBase && accessToken) {
              void fetch(
                `${apiBase}/api/mobile/wishlist?productId=${encodeURIComponent(id)}`,
                { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
              );
            }
          }}
          onMoveToCart={(p) => {
            handleAddToCart(p, 1);
            setWishlistItems((prev) => prev.filter((i) => i.id !== p.id));
            if (apiBase && accessToken) {
              void fetch(
                `${apiBase}/api/mobile/wishlist?productId=${encodeURIComponent(p.id)}`,
                { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
              );
            }
            setScreen("cart");
          }}
        />
      )}
      {screen === "profile" && currentUser && (
        <ProfileScreen
          user={currentUser}
          addresses={addresses}
          recentlyViewedItems={recentlyViewed}
          onBack={goBack}
          onOpenOrders={() => setScreen("orders")}
          onOpenWishlist={() => setScreen("wishlist")}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          onAddAddress={(addr) => setAddresses((prev) => [...prev, addr])}
          onOpenB2BStatus={() => {
            if (b2bSummary) {
              setScreen("b2b_status");
            } else {
              setScreen("b2b_register");
            }
          }}
          onOpenQuickOrder={() => setScreen("b2b_quick_order")}
          onOpenCreditLedger={() => setScreen("b2b_credit_ledger")}
          onOpenSavedAddresses={() => setScreen("saved_addresses")}
          onOpenEditProfile={() => setScreen("edit_profile")}
          onOpenHelpSupport={() => setScreen("help_support")}
          onOpenSearch={openFreshSearch}
          onOpenCoupons={() => setScreen("coupon_promos")}
          onOpenGSTInvoices={() => setScreen("b2b_gst_invoices")}
          onOpenBulkQuote={() => setScreen("b2b_bulk_quote")}
          onOpenCreditLimitRequest={() => setScreen("b2b_credit_limit")}
          onOpenAccountSettings={() => setScreen("account_settings")}
          onOpenFAQ={() => setScreen("faq")}
          onOpenTerms={() => setScreen("terms_warranty")}
          onLogout={() => setShowLogoutConfirm(true)}
        />
      )}
      {screen === "edit_profile" && currentUser && (
        <EditProfileScreen
          user={currentUser}
          accessToken={accessToken}
          onBack={goBack}
          onSaved={(updated) => {
            setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev));
            setScreen("profile");
          }}
        />
      )}
      {screen === "help_support" && (
        <HelpSupportScreen
          accessToken={accessToken}
          customerType={currentUser?.customerType}
          onBack={goBack}
          onOpenReturnRequest={() => setScreen("return_request")}
        />
      )}
      {screen === "preferences" && (
        <PreferencesScreen
          onBack={goBack}
          onLogout={handleLogout}
        />
      )}
      {screen === "saved_addresses" && currentUser && (
        <SavedAddressesScreen
          addresses={addresses}
          defaultRecipientName={currentUser.fullName}
          defaultPhone={currentUser.mobileNumber}
          onBack={goBack}
          onSelectDefaultAddress={setDefaultAddressInDb}
          onDeleteAddress={deleteAddressFromDb}
          onAddAddress={saveNewAddressToDb}
        />
      )}
      {screen === "notifications" && (
        <NotificationsScreen
          notifications={notifications}
          onBack={goBack}
          onMarkAllRead={() => {
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            if (apiBase && accessToken) {
              void fetch(`${apiBase}/api/mobile/notifications`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${accessToken}` },
              });
            }
          }}
        />
      )}
      {screen === "b2b_quick_order" && currentUser && (
        <B2BQuickOrderScreen
          customerType={currentUser.customerType}
          businessName={
            b2bSummary?.businessName || currentUser.businessName || currentUser.fullName
          }
          accessToken={accessToken}
          onBack={goBack}
          onSubmitLines={async (lines) => {
            for (const line of lines) {
              if (line.productId) {
                handleAddToCart(
                  {
                    id: line.productId,
                    name: line.name ?? line.productId,
                    retailPrice: line.retailPrice ?? line.unitPrice ?? 0,
                    wholesalePrice: line.unitPrice ?? 0,
                    stockQty: Math.max(line.quantity, 50),
                    category: "Wholesale",
                    brand: "VR Mall",
                    compatibility: "",
                  },
                  line.quantity
                );
              }
            }
            setScreen("cart");
          }}
        />
      )}
      {screen === "b2b_credit_ledger" && currentUser && (
        <B2BCreditLedgerScreen
          businessName={
            b2bSummary?.businessName || currentUser.businessName || currentUser.fullName
          }
          b2bSummary={b2bSummary}
          accessToken={accessToken}
          onBack={goBack}
        />
      )}
      {screen === "return_request" && (selectedOrder || lastOrder) && (
        <ReturnRequestScreen
          orderNumber={(selectedOrder ?? lastOrder)!.orderNumber}
          onBack={goBack}
          onSubmitReturn={async (reason, notes) => {
            const targetOrder = (selectedOrder ?? lastOrder)!;
            if (apiBase && accessToken) {
              try {
                const res = await fetch(
                  `${apiBase}/api/orders/${encodeURIComponent(targetOrder.orderNumber)}/return`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify({ reason, notes }),
                  }
                );
                if (!res.ok) {
                  const err = (await res.json().catch(() => ({}))) as { error?: string };
                  Alert.alert("Return Request", err.error ?? "Unable to submit return request.");
                  return;
                }
              } catch {
                Alert.alert("Return Request", "Network error submitting return request.");
                return;
              }
            }
            setScreen("orders");
          }}
        />
      )}
      {screen === "cart" && currentUser && (
        <CartScreen
          items={cartItems}
          customerType={currentUser.customerType}
          onBack={goBack}
          onUpdateQuantity={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onProceedToCheckout={() => setScreen("checkout")}
        />
      )}
      {screen === "checkout" && currentUser && (
        <CheckoutScreen
          items={cartItems}
          customerType={currentUser.customerType}
          accessToken={accessToken}
          initialCouponCode={appliedCoupon}
          savedAddresses={addresses}
          defaultRecipientName={currentUser.fullName}
          defaultPhone={currentUser.mobileNumber}
          onBack={goBack}
          onSetDefaultAddress={setDefaultAddressInDb}
          onSaveNewAddress={saveNewAddressToDb}
          onOpenCoupons={() => setScreen("coupon_promos")}
          onAccessTokenRefreshed={setAccessToken}
          onOrderPlaced={(summary) => {
            setLastOrder(summary);
            setOrders((prev) => [summary, ...prev]);
            setCartItems([]);
            setAppliedCoupon(undefined);
            resetScreen("order_confirmation");
          }}
        />
      )}
      {screen === "order_confirmation" && lastOrder && (
        <OrderConfirmationScreen
          order={lastOrder}
          onContinueShopping={() => resetScreen("home")}
        />
      )}
      {screen === "orders" && (
        <OrdersScreen
          orders={orders}
          cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
          wishlistCount={wishlistItems.length}
          onBack={goBack}
          onOpenWishlist={() => setScreen("wishlist")}
          onOpenCart={() => setScreen("cart")}
          onRefresh={() => hydrateAuthenticatedState(accessToken)}
          onTrackOrder={(order) => {
            setSelectedOrder(order);
            setScreen("order_tracking");
          }}
          onCancelOrder={(order) => {
            setSelectedOrder(order);
            setScreen("cancel_order");
          }}
          onReturnOrder={(order) => {
            setSelectedOrder(order);
            setScreen("return_request");
          }}
        />
      )}
      {screen === "cancel_order" && (selectedOrder || lastOrder) && (
        <CancelOrderScreen
          orderNumber={(selectedOrder ?? lastOrder)!.orderNumber}
          itemCount={(selectedOrder ?? lastOrder)!.itemCount}
          totalAmount={(selectedOrder ?? lastOrder)!.totals.totalAmount}
          paymentMethod={(selectedOrder ?? lastOrder)!.paymentMethod}
          accessToken={accessToken}
          onBack={goBack}
          onConfirmCancel={() => {
            const targetNum = (selectedOrder ?? lastOrder)!.orderNumber;
            setOrders((prev) =>
              prev.map((o) =>
                o.orderNumber === targetNum ? { ...o, paymentStatus: "CANCELLED" } : o
              )
            );
            setScreen("orders");
          }}
        />
      )}
      {screen === "payment_status" && lastOrder && (
        <PaymentStatusScreen
          orderNumber={lastOrder.orderNumber}
          amount={lastOrder.totals.totalAmount}
          status={lastOrder.paymentStatus === "FAILED" ? "FAILED" : "PENDING"}
          onBack={goBack}
          onRetryPayment={() => setScreen("checkout")}
          onCheckOrders={() => setScreen("orders")}
        />
      )}
      {screen === "search" && (
        <SearchScreen
          initialQuery={searchQuery}
          accessToken={accessToken}
          customerType={currentUser?.customerType}
          recentSearches={recentSearches}
          onBack={goBack}
          onClear={() => setSearchQuery("")}
          onSearch={(q) => {
            void runProductSearch(q);
            setRecentSearches((prev) => [q, ...prev.filter((x) => x !== q)].slice(0, 8));
            setScreen("search_results");
          }}
          onSelectProduct={(p) => {
            setSelectedProduct({
              id: p.id,
              name: p.name,
              brand: p.brand,
              category: p.category,
              compatibility: p.compatibility ?? "",
              retailPrice: p.retailPrice,
              wholesalePrice: p.wholesalePrice ?? p.retailPrice,
              stockQty: p.stockQty,
              imageUrl: p.imageUrl,
            });
            setScreen("product_details");
          }}
          onClearRecentSearches={() => setRecentSearches([])}
          onRemoveRecentSearch={(q) =>
            setRecentSearches((prev) => prev.filter((x) => x !== q))
          }
          onOpenFilters={() => setScreen("search_filters")}
          onSearchBySKU={() => setScreen("search_by_sku")}
          onSearchByBrand={() => setScreen("search_by_brand")}
          onSearchByModel={() => setScreen("search_by_model")}
        />
      )}
      {screen === "search_results" && currentUser && (
        <SearchResultsScreen
          query={searchQuery}
          results={searchResults
            .filter((p) => {
              if (
                searchFilters.brands.length > 0 &&
                !searchFilters.brands.some((b) =>
                  (p.brand || "").toLowerCase().includes(b.toLowerCase())
                )
              ) {
                return false;
              }
              if (
                searchFilters.categories.length > 0 &&
                !searchFilters.categories.some((c) =>
                  (p.category || "")
                    .toLowerCase()
                    .includes(c.split(" ")[0].toLowerCase())
                )
              ) {
                return false;
              }
              const price =
                currentUser.customerType === "APPROVED_B2B"
                  ? p.wholesalePrice ?? p.retailPrice
                  : p.retailPrice;
              if (
                searchFilters.priceMin !== undefined &&
                price < searchFilters.priceMin
              ) {
                return false;
              }
              if (
                searchFilters.priceMax !== undefined &&
                price > searchFilters.priceMax
              ) {
                return false;
              }
              if (searchFilters.inStockOnly && p.stockQty <= 0) {
                return false;
              }
              return true;
            })
            .map((p) => ({
              ...p,
              mrp: p.mrp ?? p.retailPrice,
              wholesalePrice: p.wholesalePrice ?? p.retailPrice,
            }))}
          loading={searchLoading}
          customerType={currentUser.customerType}
          cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)}
          wishlistedIds={wishlistItems.map((i) => i.id)}
          onBack={goBack}
          onOpenCart={() => setScreen("cart")}
          onToggleWishlist={handleToggleWishlist}
          onProductPress={(p) => {
            setSelectedProduct({
              id: p.id,
              name: p.name,
              brand: p.brand,
              category: p.category,
              compatibility: p.compatibility ?? "",
              retailPrice: p.retailPrice,
              wholesalePrice: p.wholesalePrice,
              stockQty: p.stockQty,
              imageUrl: p.imageUrl,
            });
            setScreen("product_details");
          }}
          onSearchChange={(q) => void runProductSearch(q)}
          onOpenFilters={() => setScreen("search_filters")}
        />
      )}
      {screen === "search_suggestions" && (
        <SearchSuggestionsScreen
          query={searchQuery}
          suggestions={[]}
          onQueryChange={setSearchQuery}
          onSuggestionSelect={(s) => {
            void runProductSearch(s.text);
            setScreen("search_results");
          }}
          onBack={goBack}
          onClear={() => setSearchQuery("")}
        />
      )}
      {screen === "search_filters" && (
        <SearchFiltersScreen
          initialQuery={searchQuery}
          initialFilters={searchFilters}
          onBack={goBack}
          onApplyFilters={(filters) => {
            setSearchFilters(filters);
            const nextQ = filters.query ?? searchQuery;
            void runProductSearch(nextQ);
            setScreen("search_results");
          }}
          onResetFilters={() => {
            setSearchQuery("");
            setSearchFilters({
              brands: [],
              categories: [],
              grades: [],
              inStockOnly: false,
              sortBy: "relevance",
            });
          }}
        />
      )}
      {screen === "search_by_brand" && (
        <SearchByBrandScreen
          accessToken={accessToken}
          cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
          onOpenCart={() => setScreen("cart")}
          onBack={goBack}
          onSelectBrand={(brand) => {
            setSelectedModelBrand(brand);
            setScreen("search_by_model");
          }}
        />
      )}
      {screen === "search_by_model" && (
        <SearchByModelScreen
          initialBrand={selectedModelBrand}
          onBack={goBack}
          onViewBrandProducts={(brand) => {
            void runProductSearch(brand);
            setScreen("search_results");
          }}
          onSelectModel={(brand, model) => {
            void runProductSearch(`${brand} ${model}`);
            setScreen("search_results");
          }}
        />
      )}
      {screen === "search_by_sku" && (
        <SearchBySKUScreen
          onBack={goBack}
          onSearch={(productId) => {
            void runProductSearch(productId);
            setScreen("search_results");
          }}
        />
      )}
      {screen === "recent_searches" && (
        <RecentSearchesScreen
          recentSearches={recentSearches.map((q, idx) => ({
            id: String(idx),
            query: q,
            timestamp: new Date(),
          }))}
          onSearchSelect={(q) => {
            void runProductSearch(q);
            setScreen("search_results");
          }}
          onSearchRemove={(id) =>
            setRecentSearches((prev) => prev.filter((_, idx) => String(idx) !== id))
          }
          onClearAll={() => setRecentSearches([])}
          onBack={goBack}
        />
      )}
      {screen === "product_listing" && currentUser && (
        <ProductListingScreen
          products={searchResults.map((p) => ({
            ...p,
            mrp: p.mrp ?? p.retailPrice,
            wholesalePrice: p.wholesalePrice ?? p.retailPrice,
          }))}
          customerType={currentUser.customerType}
          loading={searchLoading}
          onBack={goBack}
          onProductPress={(p) => {
            if (p) {
              setSelectedProduct(p);
              setScreen("product_details");
            }
          }}
          onOpenFilters={() => setScreen("search_filters")}
        />
      )}
      {screen === "product_gallery" && (
        <ProductImageGalleryScreen
          images={(
            selectedProduct?.imageUrls && selectedProduct.imageUrls.length > 0
              ? selectedProduct.imageUrls
              : selectedProduct?.imageUrl
              ? [selectedProduct.imageUrl]
              : []
          ).map((url, idx) => ({
            id: `${selectedProduct?.id ?? "img"}-${idx}`,
            url,
            alt: selectedProduct?.name,
            isDefault: idx === 0,
          }))}
          productName={selectedProduct?.name ?? "Product"}
          onBack={goBack}
        />
      )}
      {screen === "product_reviews" && (
        <ProductReviewsScreen
          productName={selectedProduct?.name ?? "Product"}
          averageRating={productAverageRating}
          totalReviews={productTotalReviews}
          reviews={productReviews}
          onBack={goBack}
          onSubmitReview={async (rating, comment) => {
            if (!selectedProduct || !apiBase || !accessToken) {
              Alert.alert("Sign In Required", "Please sign in to submit a review.");
              return;
            }
            try {
              const res = await fetch(
                `${apiBase}/api/mobile/products/${selectedProduct.id}/reviews`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`,
                  },
                  body: JSON.stringify({
                    rating,
                    comment: comment.trim() || "Rated product",
                  }),
                }
              );
              const data = await res.json();
              if (!res.ok) {
                Alert.alert("Review Error", data.error ?? "Unable to submit review.");
                return;
              }
              const listRes = await fetch(
                `${apiBase}/api/mobile/products/${selectedProduct.id}/reviews`
              );
              if (listRes.ok) {
                const listData = await listRes.json();
                setProductReviews(
                  Array.isArray(listData.reviews) ? listData.reviews : []
                );
                setProductAverageRating(Number(listData.averageRating ?? rating));
                setProductTotalReviews(Number(listData.totalReviews ?? 1));
              }
            } catch {
              Alert.alert("Network Error", "Unable to submit review right now.");
            }
          }}
        />
      )}
      {screen === "account_settings" && (
        <AccountSettingsScreen
          initialSettings={accountSettings}
          onBack={goBack}
          onChange={(next) => {
            setAccountSettings(next);
            void saveAccountSettings(next);
          }}
          onSave={(next) => {
            setAccountSettings(next);
            void saveAccountSettings(next);
            Alert.alert("Saved", "Account settings updated.");
            setScreen("profile");
          }}
          onClearCache={() => {
            setRecentlyViewed([]);
            setRecentSearches([]);
            Alert.alert("Cache Cleared", "Temporary search and view cache cleared.");
          }}
          onOpenTerms={() => setScreen("terms_warranty")}
        />
      )}
      {screen === "add_edit_address" && (
        <AddEditAddressScreen
          mode="add"
          onBack={goBack}
          onSave={(addr) => {
            const nextAddr = {
              id: `addr-${Date.now()}`,
              label: addr.addressType || "Address",
              recipientName: addr.name,
              phone: addr.mobile,
              line1: addr.addressLine1,
              city: addr.city,
              state: addr.state,
              postalCode: addr.pincode,
              isDefault: false,
            };
            setAddresses((prev) => [...prev, nextAddr]);
            if (apiBase && accessToken) {
              void fetch(`${apiBase}/api/mobile/profile`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(nextAddr),
              });
            }
            setScreen("saved_addresses");
          }}
        />
      )}
      {screen === "delivery_location" && (
        <DeliveryLocationSelectionScreen
          recentLocations={[]}
          popularLocations={[]}
          onLocationSelect={() => setScreen("home")}
          onSearchLocations={async () => []}
          onUseCurrentLocation={() => setScreen("home")}
          onBack={goBack}
        />
      )}
      {screen === "wallet_credits" && currentUser && (
        <WalletStoreCreditsScreen
          balance={walletBalance}
          userName={currentUser.fullName}
          onBack={goBack}
          onAddMoney={(amt) => setWalletBalance((b) => b + amt)}
        />
      )}
      {screen === "coupon_promos" && (
        <CouponPromosScreen
          cartTotal={cartItems.reduce(
            (sum, item) => sum + item.product.retailPrice * item.quantity,
            0
          )}
          accessToken={accessToken}
          appliedCouponCode={appliedCoupon}
          onBack={goBack}
          onApplyCoupon={(code) => {
            setAppliedCoupon(code);
            Alert.alert("Coupon Applied", `${code} applied.`);
            goBack();
          }}
          onRemoveCoupon={() => setAppliedCoupon(undefined)}
        />
      )}
      {screen === "faq" && (
        <FAQScreen
          onBack={goBack}
          onContactSupport={() => setScreen("help_support")}
        />
      )}
      {screen === "terms_warranty" && (
        <TermsPrivacyWarrantyScreen onBack={goBack} />
      )}
      {screen === "order_tracking" && (selectedOrder || lastOrder) && (() => {
        const ord = (selectedOrder ?? lastOrder)!;
        const isCancelled =
          ord.status === "CANCELLED" ||
          ord.paymentStatus === "CANCELLED" ||
          ord.paymentStatus === "CANCELLATION_PENDING";
        const isPaid = ord.paymentStatus === "SUCCESS";
        const statusMap: Record<
          string,
          "placed" | "confirmed" | "packed" | "shipped" | "out_for_delivery" | "delivered" | "cancelled"
        > = {
          PENDING_PAYMENT: "placed",
          PLACED: "placed",
          CONFIRMED: "confirmed",
          PACKED: "packed",
          PROCESSING: "packed",
          SHIPPED: "shipped",
          DISPATCHED: "shipped",
          OUT_FOR_DELIVERY: "out_for_delivery",
          DELIVERED: "delivered",
          CANCELLED: "cancelled",
          REFUNDED: "cancelled",
        };
        const mappedStatus =
          (ord.status && statusMap[ord.status.toUpperCase()]) ||
          (isCancelled ? "cancelled" : isPaid ? "confirmed" : "placed");
        const liveEvents =
          ord.statusHistory && ord.statusHistory.length > 0
            ? [...ord.statusHistory].reverse().map((h) => ({
                status: h.status
                  .replace(/_/g, " ")
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase()),
                timestamp: new Date(h.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                description: h.note || `Order status updated to ${h.status.replace(/_/g, " ").toLowerCase()}.`,
              }))
            : [
                {
                  status: "Order Placed",
                  timestamp: ord.createdAt
                    ? new Date(ord.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Confirmed",
                  description: `Order #${ord.orderNumber} (${ord.itemCount} units) received.`,
                },
                ...(isPaid
                  ? [
                      {
                        status: "Payment Confirmed",
                        timestamp: "Verified",
                        description: "Payment settled. Warehouse packing queued.",
                      },
                    ]
                  : []),
              ];
        return (
          <OrderTrackingScreen
            orderNumber={ord.orderNumber}
            currentStatus={mappedStatus}
            trackingEvents={liveEvents}
            wishlistCount={wishlistItems.length}
            cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
            onBack={goBack}
            onOpenWishlist={() => setScreen("wishlist")}
            onOpenCart={() => setScreen("cart")}
            onContactSupport={() => setScreen("help_support")}
          />
        );
      })()}
      {screen === "payment_processing" && lastOrder && (
        <PaymentProcessingScreen
          orderNumber={lastOrder.orderNumber}
          amount={lastOrder.totals.totalAmount}
          paymentMethod="UPI"
          onComplete={(ok) =>
            setScreen(ok ? "order_confirmation" : "payment_status")
          }
        />
      )}
      {screen === "return_status" && (selectedOrder || lastOrder) && (() => {
        const ord = (selectedOrder ?? lastOrder)!;
        const ret = ord.returnSummary;
        const rawStatus = (ret?.status ?? ord.status ?? "REQUESTED").toLowerCase();
        const mappedStatus = (
          [
            "requested",
            "approved",
            "pickup_scheduled",
            "picked_up",
            "received",
            "inspecting",
            "approved_refund",
            "rejected",
            "completed",
          ].includes(rawStatus)
            ? rawStatus
            : rawStatus === "returned"
              ? "requested"
              : "requested"
        ) as
          | "requested"
          | "approved"
          | "pickup_scheduled"
          | "picked_up"
          | "received"
          | "inspecting"
          | "approved_refund"
          | "rejected"
          | "completed";
        return (
          <ReturnRequestStatusScreen
            returnStatus={{
              returnId:
                ret?.returnNumber ?? `RET-${ord.orderNumber.replace(/^ORD-?/i, "")}`,
              orderId: ord.orderNumber,
              productName: ord.previewTitle ?? "Spare Part Order",
              productSku: ord.previewSku ?? ord.orderNumber,
              status: mappedStatus,
              requestDate: new Date(
                ret?.createdAt ?? ord.createdAt ?? Date.now()
              ),
              reason: ret?.reason ?? "Return requested",
              refundAmount: ret?.refundAmount ?? ord.totals.totalAmount,
              timeline: (ord.statusHistory ?? []).map((h, idx) => ({
                id: `${ord.orderNumber}-ret-${idx}`,
                status: h.status,
                description: h.note ?? `Order status updated to ${h.status}`,
                timestamp: new Date(h.createdAt),
                isCompleted: true,
              })),
            }}
            onBack={goBack}
            onContactSupport={() => setScreen("help_support")}
            onViewOrder={() => setScreen("orders")}
          />
        );
      })()}
      {screen === "refund_status" && (selectedOrder || lastOrder) && (() => {
        const ord = (selectedOrder ?? lastOrder)!;
        const ref = ord.refundSummary;
        const rawStatus = (ref?.status ?? "processing").toLowerCase();
        const mappedStatus = (
          [
            "initiated",
            "processing",
            "approved",
            "completed",
            "failed",
            "cancelled",
          ].includes(rawStatus)
            ? rawStatus
            : "processing"
        ) as
          | "initiated"
          | "processing"
          | "approved"
          | "completed"
          | "failed"
          | "cancelled";
        return (
          <RefundStatusScreen
            refundStatus={{
              refundId:
                ref?.refundId ?? `REF-${ord.orderNumber.replace(/^ORD-?/i, "")}`,
              orderId: ord.orderNumber,
              returnId: ord.returnSummary?.returnNumber,
              amount: ref?.amount ?? ord.totals.totalAmount,
              status: mappedStatus,
              initiatedDate: new Date(
                ref?.createdAt ?? ord.createdAt ?? Date.now()
              ),
              paymentMethod: ord.paymentMethod || "UPI",
              accountDetails: "Original payment method",
              reason: ref?.reason ?? "Order cancellation / return",
              timeline: (ord.statusHistory ?? []).map((h, idx) => ({
                id: `${ord.orderNumber}-ref-${idx}`,
                status: h.status,
                description: h.note ?? `Order status updated to ${h.status}`,
                timestamp: new Date(h.createdAt),
                isCompleted: true,
              })),
            }}
            onBack={goBack}
            onViewOrder={() => setScreen("orders")}
            onContactSupport={() => setScreen("help_support")}
          />
        );
      })()}
      {screen === "b2b_gst_invoices" && currentUser && (
        <B2BGSTInvoicesScreen
          gstNumber={b2bSummary?.referenceCode ? `Ref: ${b2bSummary.referenceCode}` : "B2B GST Account"}
          businessName={b2bSummary?.businessName || currentUser.businessName || currentUser.fullName}
          invoices={orders
            .filter((o) => o.status !== "CANCELLED" && o.paymentStatus !== "CANCELLED")
            .map((o) => {
              const taxable = Math.max(0, o.totals.subtotal - o.totals.discountAmount);
              const halfTax = Math.round(o.totals.taxAmount / 2);
              return {
                id: o.orderNumber,
                invoiceNumber: `INV-${o.orderNumber.replace(/^ORD-?/i, "")}`,
                orderNumber: o.orderNumber,
                date: (o.createdAt ?? new Date().toISOString()).slice(0, 10),
                amount: taxable,
                cgst: halfTax,
                sgst: o.totals.taxAmount - halfTax,
                igst: 0,
                totalAmount: o.totals.totalAmount,
                status: o.paymentStatus === "SUCCESS" ? "paid" : "pending",
              };
            })}
          onBack={goBack}
          onDownloadInvoice={(id) => {
            if (!apiBase || !accessToken) {
              Alert.alert("Invoice Unavailable", "Sign in to download GST invoice.");
              return;
            }
            const url = `${apiBase}/api/orders/${encodeURIComponent(id)}/invoice?token=${encodeURIComponent(accessToken)}`;
            void Linking.openURL(url).catch(() => {
              Alert.alert("Invoice", "Unable to open GST invoice in browser.");
            });
          }}
          onViewInvoice={(id) => {
            if (apiBase && accessToken) {
              const url = `${apiBase}/api/orders/${encodeURIComponent(id)}/invoice?token=${encodeURIComponent(accessToken)}`;
              void Linking.openURL(url).catch(() => {
                const matched = orders.find((o) => o.orderNumber === id);
                if (matched) {
                  setSelectedOrder(matched);
                  setScreen("order_tracking");
                }
              });
              return;
            }
            const matched = orders.find((o) => o.orderNumber === id);
            if (matched) {
              setSelectedOrder(matched);
              setScreen("order_tracking");
            }
          }}
        />
      )}
      {screen === "b2b_bulk_quote" && currentUser && (
        <B2BBulkQuoteRequestScreen
          businessName={
            b2bSummary?.businessName || currentUser.businessName || currentUser.fullName
          }
          accessToken={accessToken}
          onBack={goBack}
          onSubmitQuote={(items, _notes, quoteId) => {
            Alert.alert(
              "Quote Requested",
              quoteId
                ? `Submitted ${items.length} SKU line(s). Reference: ${quoteId}`
                : `Submitted ${items.length} SKU line(s).`
            );
            setScreen("profile");
          }}
        />
      )}
      {screen === "b2b_credit_limit" && currentUser && (
        <B2BCreditLimitRequestScreen
          currentLimit={500000}
          utilizedAmount={181130}
          businessName={b2bSummary?.businessName || currentUser.fullName}
          onBack={goBack}
          onSubmitRequest={(limit) => {
            Alert.alert(
              "Request Submitted",
              `Credit limit increase to ₹${limit.toLocaleString("en-IN")} requested.`
            );
            setScreen("profile");
          }}
        />
      )}
      {screen === "b2b_approved_rejected" && (
        <B2BApprovedRejectedScreen
          status={b2bSummary?.status === "REJECTED" ? "rejected" : "approved"}
          businessName={b2bSummary?.businessName}
          onBack={goBack}
          onReapply={() => setScreen("b2b_register")}
          onViewDashboard={() => setScreen("b2b_quick_order")}
        />
      )}
      {screen === "b2b_additional_info" && (
        <AdditionalInformationRequestScreen
          applicationId={b2bSummary?.referenceCode ?? "B2B-APP"}
          requests={[]}
          onBack={goBack}
          onSubmit={() => setScreen("b2b_status")}
          onUploadDocument={async () => {}}
        />
      )}
      {screen === "b2b_business_profile" && currentUser && (
        <BusinessProfileScreen
          profile={{
            businessName: b2bSummary?.businessName || currentUser.fullName,
            businessType: "Mobile Repair Centre",
            gstNumber: "27AABCU9603R1ZM",
            panNumber: "AABCU9603R",
            registrationDate: new Date(),
            address: {
              street: "Shop 12, Mobile Market",
              city: "Pune",
              state: "MH",
              pincode: "411001",
            },
            contactPerson: currentUser.fullName,
            contactEmail: currentUser.email ?? "",
            contactPhone: currentUser.mobileNumber ?? "",
            creditLimit: 500000,
            creditUsed: 181130,
            accountStatus: "active",
            verificationStatus: "verified",
          }}
          onBack={goBack}
          onEdit={() => setScreen("b2b_register")}
          onViewDocuments={() => setScreen("b2b_upload_docs")}
          onViewCreditDetails={() => setScreen("b2b_credit_ledger")}
        />
      )}
      {screen === "b2b_business_address" && (
        <BusinessAddressScreen
          onBack={goBack}
          onContinue={() => setScreen("b2b_gstin_details")}
        />
      )}
      {screen === "b2b_gstin_details" && (
        <GSTINDetailsScreen
          onBack={goBack}
          onContinue={() => setScreen("b2b_pan_details")}
        />
      )}
      {screen === "b2b_pan_details" && (
        <PANDetailsScreen
          onBack={goBack}
          onContinue={() => setScreen("b2b_upload_docs")}
        />
      )}
      {screen === "b2b_upload_docs" && (
        <UploadBusinessDocumentsScreen
          documents={[]}
          onBack={goBack}
          onUploadDocument={async () => {}}
          onRemoveDocument={() => {}}
          onContinue={() => setScreen("b2b_preview")}
        />
      )}
      {screen === "b2b_preview" && (
        <B2BApplicationPreviewScreen
          applicationData={{
            businessDetails: {
              businessName: b2bSummary?.businessName ?? "",
              businessType: "Mobile Repair Centre",
              contactPerson: currentUser?.fullName ?? "",
              email: currentUser?.email ?? "",
              phone: currentUser?.mobileNumber ?? "",
            },
            businessAddress: {
              building: "",
              street: "",
              city: "",
              state: "",
              pincode: "",
            },
            documents: [],
          }}
          onBack={goBack}
          onEdit={() => setScreen("b2b_register")}
          onSubmit={() => setScreen("b2b_submit_success")}
        />
      )}
      {screen === "b2b_submit_success" && (
        <B2BApplicationSubmissionSuccessScreen
          applicationId={b2bSummary?.referenceCode ?? "B2B-NEW"}
          submittedDate={new Date()}
          estimatedVerificationDays={2}
          onBackToHome={() => setScreen("home")}
          onViewApplication={() => setScreen("b2b_status")}
          onContactSupport={() => setScreen("help_support")}
        />
      )}
      <LogoutConfirmationScreen
        visible={showLogoutConfirm}
        userName={currentUser?.fullName}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          handleLogout();
        }}
      />
      {(
        (["home", "catalog", "wishlist", "profile", "edit_profile", "saved_addresses", "b2b_quick_order", "b2b_credit_ledger", "cart", "checkout", "search_results", "product_listing", "wallet_credits", "b2b_gst_invoices", "b2b_bulk_quote", "b2b_credit_limit", "b2b_business_profile"].includes(screen) && !currentUser) ||
        (screen === "product_details" && (!currentUser || !selectedProduct)) ||
        (screen === "b2b_status" && !b2bSummary) ||
        (["order_confirmation", "payment_status", "payment_processing"].includes(screen) && !lastOrder) ||
        (["return_request", "cancel_order", "order_tracking", "return_status", "refund_status"].includes(screen) && !(selectedOrder || lastOrder))
      ) && (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF", justifyContent: "center", alignItems: "center", padding: 24 }}>
          <View style={{ backgroundColor: "#FFFFFF", borderRadius: 20, padding: 22, alignItems: "center", gap: 12, width: "100%", maxWidth: 340 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: "#0F172A", textAlign: "center" }}>
              Unable to open this screen
            </Text>
            <Text style={{ fontSize: 13, color: "#64748B", textAlign: "center" }}>
              Required session or item data is not available.
            </Text>
            <Pressable
              onPress={() => (nav.history.length > 0 ? goBack() : resetScreen(currentUser ? "home" : "login"))}
              style={{ backgroundColor: "#0B4EDB", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                {nav.history.length > 0 ? "Go Back" : currentUser ? "Go to Home" : "Go to Sign In"}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      )}
      </Animated.View>
      {currentUser &&
      cartItems.length > 0 &&
      ![
        "splash",
        "login",
        "register",
        "forgot_password",
        "cart",
        "checkout",
        "payment_processing",
        "payment_status",
        "order_confirmation",
      ].includes(screen) ? (
        <FloatingCartBar
          cartItems={cartItems}
          customerType={currentUser.customerType}
          onUpdateCartQty={handleUpdateCartQty}
          onOpenCart={() => setScreen("cart")}
          bottomOffset={showBottomNav ? 4 : 10}
        />
      ) : null}
      {showBottomNav ? (
        <BottomNavBar
          activeTab={activeBottomTab}
          onSelectTab={handleBottomTabPress}
        />
      ) : null}
      </View>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
