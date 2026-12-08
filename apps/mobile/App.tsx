import { Component, ErrorInfo, ReactNode, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Alert, BackHandler, Pressable, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { MobileUser } from "./src/lib/auth";
import { getApiBaseUrl } from "./src/lib/api";
import { B2BApplicationSummary } from "./src/lib/b2b";
import { CartItem, OrderConfirmationSummary } from "./src/lib/cart";
import { SavedAddress } from "./src/lib/catalog";
import { HomeProductCard } from "./src/lib/home";
import {
  AccountSettingsState,
  DEFAULT_ACCOUNT_SETTINGS,
  clearMobileSession,
  loadAccountSettings,
  loadMobileSession,
  refreshMobileAccessToken,
  saveAccountSettings,
  saveMobileSession,
} from "./src/lib/session";
import { AccountSettingsScreen } from "./src/screens/AccountSettingsScreen";
import { AddEditAddressScreen } from "./src/screens/AddEditAddressScreen";
import { AdditionalInformationRequestScreen } from "./src/screens/AdditionalInformationRequestScreen";
import { AppInitializationScreen } from "./src/screens/AppInitializationScreen";
import { AppPermissionsScreen } from "./src/screens/AppPermissionsScreen";
import { B2BApplicationPreviewScreen } from "./src/screens/B2BApplicationPreviewScreen";
import { B2BApplicationStatusScreen } from "./src/screens/B2BApplicationStatusScreen";
import { B2BApplicationSubmissionSuccessScreen } from "./src/screens/B2BApplicationSubmissionSuccessScreen";
import { B2BApprovedRejectedScreen } from "./src/screens/B2BApprovedRejectedScreen";
import { B2BBulkQuoteRequestScreen } from "./src/screens/B2BBulkQuoteRequestScreen";
import { B2BCreditLedgerScreen } from "./src/screens/B2BCreditLedgerScreen";
import { B2BCreditLimitRequestScreen } from "./src/screens/B2BCreditLimitRequestScreen";
import { B2BGSTInvoicesScreen } from "./src/screens/B2BGSTInvoicesScreen";
import { B2BQuickOrderScreen } from "./src/screens/B2BQuickOrderScreen";
import { B2BRegistrationScreen } from "./src/screens/B2BRegistrationScreen";
import { BusinessAddressScreen } from "./src/screens/BusinessAddressScreen";
import { BusinessProfileScreen } from "./src/screens/BusinessProfileScreen";
import { CancelOrderScreen } from "./src/screens/CancelOrderScreen";
import { CartScreen } from "./src/screens/CartScreen";
import { BottomNavBar, BottomNavTabKey } from "./src/components/BottomNavBar";
import { CategoriesScreen } from "./src/screens/CategoriesScreen";
import { CatalogScreen } from "./src/screens/CatalogScreen";
import { CheckoutScreen } from "./src/screens/CheckoutScreen";
import { CompatibilityCheckScreen } from "./src/screens/CompatibilityCheckScreen";
import { CouponPromosScreen } from "./src/screens/CouponPromosScreen";
import { DeliveryLocationSelectionScreen } from "./src/screens/DeliveryLocationSelectionScreen";
import { EditProfileScreen } from "./src/screens/EditProfileScreen";
import { EmptyStatesScreen } from "./src/screens/EmptyStatesScreen";
import { FAQScreen } from "./src/screens/FAQScreen";
import { ForgotPasswordScreen } from "./src/screens/ForgotPasswordScreen";
import { GSTINDetailsScreen } from "./src/screens/GSTINDetailsScreen";
import { HelpSupportScreen } from "./src/screens/HelpSupportScreen";
import { HomeScreen, clearHomeCache, prefetchHomeFeed } from "./src/screens/HomeScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { LogoutConfirmationScreen } from "./src/screens/LogoutConfirmationScreen";
import {
  MobileNotificationItem,
  NotificationsScreen,
} from "./src/screens/NotificationsScreen";
import { OfflineMaintenanceScreen } from "./src/screens/OfflineMaintenanceScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { OrderConfirmationScreen } from "./src/screens/OrderConfirmationScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { OrderTrackingScreen } from "./src/screens/OrderTrackingScreen";
import { PANDetailsScreen } from "./src/screens/PANDetailsScreen";
import { PaymentProcessingScreen } from "./src/screens/PaymentProcessingScreen";
import { PaymentStatusScreen } from "./src/screens/PaymentStatusScreen";
import { PreferencesScreen } from "./src/screens/PreferencesScreen";
import { ProductDetailsScreen } from "./src/screens/ProductDetailsScreen";
import { ProductImageGalleryScreen } from "./src/screens/ProductImageGalleryScreen";
import { ProductListingScreen } from "./src/screens/ProductListingScreen";
import { ProductReviewsScreen } from "./src/screens/ProductReviewsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { RecentSearchesScreen } from "./src/screens/RecentSearchesScreen";
import { RefundStatusScreen } from "./src/screens/RefundStatusScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { ReturnRequestScreen } from "./src/screens/ReturnRequestScreen";
import { ReturnRequestStatusScreen } from "./src/screens/ReturnRequestStatusScreen";
import { SavedAddressesScreen } from "./src/screens/SavedAddressesScreen";
import { SearchByBrandScreen } from "./src/screens/SearchByBrandScreen";
import { SearchByModelScreen } from "./src/screens/SearchByModelScreen";
import { SearchBySKUScreen } from "./src/screens/SearchBySKUScreen";
import {
  SearchFilters,
  SearchFiltersScreen,
} from "./src/screens/SearchFiltersScreen";
import { SearchResultsScreen } from "./src/screens/SearchResultsScreen";
import { SearchScreen } from "./src/screens/SearchScreen";
import { SearchSuggestionsScreen } from "./src/screens/SearchSuggestionsScreen";
import { SelectAccountTypeScreen } from "./src/screens/SelectAccountTypeScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { TermsPrivacyWarrantyScreen } from "./src/screens/TermsPrivacyWarrantyScreen";
import { UploadBusinessDocumentsScreen } from "./src/screens/UploadBusinessDocumentsScreen";
import { WalletStoreCreditsScreen } from "./src/screens/WalletStoreCreditsScreen";
import { WishlistScreen } from "./src/screens/WishlistScreen";

type ScreenState =
  | "splash"
  | "app_init"
  | "app_permissions"
  | "onboarding"
  | "select_account_type"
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
  | "compatibility_check"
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
  | "refund_status"
  | "empty_states"
  | "offline_maintenance";

const ROOT_EXIT_SCREENS = new Set<ScreenState>([
  "home",
  "login",
  "onboarding",
  "splash",
  "app_init",
  "app_permissions",
]);

const SKIP_HISTORY_FROM = new Set<ScreenState>([
  "splash",
  "onboarding",
  "app_init",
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
  const [recentSearches, setRecentSearches] = useState<string[]>([
    "iPhone 15 Pro OLED",
    "Samsung S23 Ultra Display",
  ]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>(undefined);
  const [walletBalance, setWalletBalance] = useState<number>(2500);
  const [recentlyViewed, setRecentlyViewed] = useState<HomeProductCard[]>([]);
  const [accountSettings, setAccountSettings] = useState<AccountSettingsState>(
    DEFAULT_ACCOUNT_SETTINGS
  );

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

  const runProductSearch = async (query: string) => {
    setSearchQuery(query);
    if (!apiBase) return;
    setSearchLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      const res = await fetch(
        `${apiBase}/api/mobile/products?q=${encodeURIComponent(query)}`,
        { headers }
      );
      if (res.ok) {
        const json = (await res.json()) as { products?: HomeProductCard[] };
        setSearchResults(json.products ?? []);
      }
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    if (screen !== "splash") return;
    let active = true;
    void (async () => {
      const saved = await loadMobileSession();
      if (!active) return;
      if (saved?.user) {
        setCurrentUser(saved.user);
        const token = saved.accessToken ?? "";
        setAccessToken(token);
        prefetchHomeFeed(token);
        void hydrateAuthenticatedState(token);
        if (apiBase) {
          void refreshMobileAccessToken(apiBase).then((fresh) => {
            if (fresh && active) {
              setAccessToken(fresh);
              void hydrateAuthenticatedState(fresh);
            }
          });
        }
        resetScreen("home");
      } else {
        resetScreen("onboarding");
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
    prefetchHomeFeed(nextAccess);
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
    "app_init",
    "app_permissions",
    "onboarding",
    "select_account_type",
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
    "empty_states",
    "offline_maintenance",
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
        screen === "recent_searches" ||
        screen === "compatibility_check"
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
      setScreen("search");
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
      <View style={{ flex: 1 }}>
      {screen === "splash" && <SplashScreen />}
      {screen === "onboarding" && (
        <OnboardingScreen onFinish={() => resetScreen("login")} />
      )}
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
      {screen === "home" && currentUser && (
        <HomeScreen
          user={currentUser}
          accessToken={accessToken}
          onLogout={handleLogout}
          onOpenCart={() => setScreen("cart")}
          onOpenOrders={() => setScreen("orders")}
          onOpenCatalog={() => {
            setSelectedCatalogCategory(null);
            setScreen("catalog");
          }}
          onOpenCategories={() => setScreen("categories")}
          onOpenCategory={(cat) => {
            setSelectedCatalogCategory({ id: cat.id, name: cat.name });
            setScreen("catalog");
          }}
          onOpenWishlist={() => setScreen("wishlist")}
          onOpenProfile={() => setScreen("profile")}
          onOpenSearch={(q) => {
            if (q && q.trim()) {
              const trimmed = q.trim();
              void runProductSearch(trimmed);
              setRecentSearches((prev) =>
                [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 8)
              );
              setScreen("search_results");
            } else {
              setScreen("search");
            }
          }}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onToggleWishlist={handleToggleWishlist}
          wishlistedIds={wishlistItems.map((i) => i.id)}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          cartCountOverride={cartItems.reduce((s, i) => s + i.quantity, 0)}
          wishlistCountOverride={wishlistItems.length}
        />
      )}
      {screen === "categories" && (
        <CategoriesScreen
          onBack={goBack}
          onSelectCategory={(cat) => {
            setSelectedCatalogCategory({ id: cat.id, name: cat.name });
            setScreen("catalog");
          }}
        />
      )}
      {screen === "catalog" && currentUser && (
        <CatalogScreen
          customerType={currentUser.customerType}
          accessToken={accessToken}
          initialCategory={selectedCatalogCategory?.name ?? "All Parts"}
          initialCategoryId={selectedCatalogCategory?.id}
          onBack={goBack}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          onAddToCart={(p) => handleAddToCart(p, 1)}
        />
      )}
      {screen === "product_details" && currentUser && selectedProduct && (
        <ProductDetailsScreen
          product={selectedProduct}
          customerType={currentUser.customerType}
          isWishlisted={wishlistItems.some((i) => i.id === selectedProduct.id)}
          onBack={goBack}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={(p, qty) => {
            handleAddToCart(p, qty);
            setScreen("cart");
          }}
        />
      )}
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
          onOpenSearch={() => setScreen("search")}
          onOpenCompatibility={() => setScreen("compatibility_check")}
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
                    name: line.name ?? line.sku,
                    sku: line.sku,
                    retailPrice: line.retailPrice ?? line.unitPrice ?? 0,
                    wholesalePrice: line.unitPrice ?? 0,
                    stockQty: Math.max(line.quantity, 50),
                    category: "Wholesale",
                    brand: "VRShop1",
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
          onBack={goBack}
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
      {screen === "app_init" && (
        <AppInitializationScreen onComplete={() => setScreen("onboarding")} />
      )}
      {screen === "app_permissions" && (
        <AppPermissionsScreen
          onComplete={() => setScreen("home")}
          onSkip={() => setScreen("home")}
        />
      )}
      {screen === "select_account_type" && (
        <SelectAccountTypeScreen
          onSelect={(type) =>
            setScreen(type === "business" ? "b2b_register" : "register")
          }
          onBack={goBack}
        />
      )}
      {screen === "search" && (
        <SearchScreen
          initialQuery={searchQuery}
          accessToken={accessToken}
          customerType={currentUser?.customerType}
          recentSearches={recentSearches}
          onBack={goBack}
          onSearch={(q) => {
            void runProductSearch(q);
            setRecentSearches((prev) => [q, ...prev.filter((x) => x !== q)].slice(0, 8));
            setScreen("search_results");
          }}
          onSelectProduct={(p) => {
            setSelectedProduct({
              id: p.id,
              sku: p.sku,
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
              sku: p.sku,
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
          onBack={goBack}
          onSelectBrand={(brand) => {
            void runProductSearch(brand);
            setScreen("search_results");
          }}
        />
      )}
      {screen === "search_by_model" && (
        <SearchByModelScreen
          onBack={goBack}
          onSelectModel={(brand, model) => {
            void runProductSearch(`${brand} ${model}`);
            setScreen("search_results");
          }}
        />
      )}
      {screen === "search_by_sku" && (
        <SearchBySKUScreen
          onBack={goBack}
          onSearch={(sku) => {
            void runProductSearch(sku);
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
      {screen === "compatibility_check" && currentUser && (
        <CompatibilityCheckScreen
          customerType={currentUser.customerType}
          accessToken={accessToken}
          onBack={goBack}
          onViewProduct={async (id, sku, name) => {
            if (apiBase) {
              try {
                const res = await fetch(
                  `${apiBase}/api/mobile/products?q=${encodeURIComponent(sku)}&limit=10`,
                  {
                    headers: accessToken
                      ? { Authorization: `Bearer ${accessToken}` }
                      : undefined,
                  }
                );
                if (res.ok) {
                  const data = (await res.json()) as {
                    items?: Array<{
                      id: string;
                      sku: string;
                      name: string;
                      brandName?: string;
                      categoryName?: string;
                      compatibility?: string;
                      retailPrice: number;
                      wholesalePrice: number;
                      stockQty: number;
                      moq?: number;
                    }>;
                  };
                  const matched =
                    data.items?.find((item) => item.id === id) ??
                    data.items?.[0];
                  if (matched) {
                    setSelectedProduct({
                      id: matched.id,
                      sku: matched.sku,
                      name: matched.name,
                      brand: matched.brandName ?? "OEM",
                      category: matched.categoryName ?? "Spare Parts",
                      compatibility: matched.compatibility ?? "",
                      retailPrice: Number(matched.retailPrice),
                      wholesalePrice: Number(matched.wholesalePrice),
                      stockQty: Number(matched.stockQty ?? 1),
                    });
                    setScreen("product_details");
                    return;
                  }
                }
              } catch {
                // fallback below
              }
            }
            setSelectedProduct({
              id,
              sku,
              name,
              brand: "OEM",
              category: "Spare Parts",
              compatibility: "",
              retailPrice: 0,
              wholesalePrice: 0,
              stockQty: 1,
            });
            setScreen("product_details");
          }}
        />
      )}
      {screen === "product_gallery" && (
        <ProductImageGalleryScreen
          images={[]}
          productName={selectedProduct?.name ?? "Product"}
          onBack={goBack}
        />
      )}
      {screen === "product_reviews" && (
        <ProductReviewsScreen
          productName={selectedProduct?.name ?? "Product"}
          averageRating={4.5}
          totalReviews={24}
          reviews={[]}
          onBack={goBack}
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
            onBack={goBack}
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
      {screen === "return_status" && (selectedOrder || lastOrder) && (
        <ReturnRequestStatusScreen
          returnStatus={{
            returnId: "RET-9012",
            orderId: (selectedOrder ?? lastOrder)!.orderNumber,
            productName: "Spare Part Order",
            productSku: "VP-PART",
            status: "approved",
            requestDate: new Date(),
            reason: "Defective part",
            refundAmount: (selectedOrder ?? lastOrder)!.totals.totalAmount,
            timeline: [],
          }}
          onBack={goBack}
          onContactSupport={() => setScreen("help_support")}
          onViewOrder={() => setScreen("orders")}
        />
      )}
      {screen === "refund_status" && (selectedOrder || lastOrder) && (
        <RefundStatusScreen
          refundStatus={{
            refundId: "REF-8821",
            orderId: (selectedOrder ?? lastOrder)!.orderNumber,
            amount: (selectedOrder ?? lastOrder)!.totals.totalAmount,
            status: "processing",
            initiatedDate: new Date(),
            paymentMethod: "UPI",
            accountDetails: "Registered UPI",
            reason: "Order cancellation / return",
            timeline: [],
          }}
          onBack={goBack}
          onViewOrder={() => setScreen("orders")}
          onContactSupport={() => setScreen("help_support")}
        />
      )}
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
          onDownloadInvoice={(id) =>
            Alert.alert("Invoice", `GST invoice ${id} summary ready for order.`)
          }
          onViewInvoice={(id) => {
            const matched = orders.find((o) => o.orderNumber === id);
            if (matched) {
              setSelectedOrder(matched);
              setScreen("order_tracking");
            } else {
              Alert.alert("Invoice Preview", `GST invoice ${id}`);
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
      {screen === "empty_states" && (
        <EmptyStatesScreen onBack={goBack} />
      )}
      {screen === "offline_maintenance" && (
        <OfflineMaintenanceScreen
          onRetry={() => setScreen("home")}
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
        (["home", "catalog", "wishlist", "profile", "edit_profile", "saved_addresses", "b2b_quick_order", "b2b_credit_ledger", "cart", "checkout", "search_results", "product_listing", "compatibility_check", "wallet_credits", "b2b_gst_invoices", "b2b_bulk_quote", "b2b_credit_limit", "b2b_business_profile"].includes(screen) && !currentUser) ||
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
      </View>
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
