import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileUser } from "./src/lib/auth";
import { B2BApplicationSummary } from "./src/lib/b2b";
import { CartItem, OrderConfirmationSummary } from "./src/lib/cart";
import { SavedAddress } from "./src/lib/catalog";
import { HomeProductCard } from "./src/lib/home";
import {
  clearMobileSession,
  loadMobileSession,
  saveMobileSession,
} from "./src/lib/session";
import { B2BApplicationStatusScreen } from "./src/screens/B2BApplicationStatusScreen";
import { B2BCreditLedgerScreen } from "./src/screens/B2BCreditLedgerScreen";
import { B2BQuickOrderScreen } from "./src/screens/B2BQuickOrderScreen";
import { B2BRegistrationScreen } from "./src/screens/B2BRegistrationScreen";
import { CancelOrderScreen } from "./src/screens/CancelOrderScreen";
import { CartScreen } from "./src/screens/CartScreen";
import { CatalogScreen } from "./src/screens/CatalogScreen";
import { CheckoutScreen } from "./src/screens/CheckoutScreen";
import { EditProfileScreen } from "./src/screens/EditProfileScreen";
import { ForgotPasswordScreen } from "./src/screens/ForgotPasswordScreen";
import { HelpSupportScreen } from "./src/screens/HelpSupportScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import {
  MobileNotificationItem,
  NotificationsScreen,
} from "./src/screens/NotificationsScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { OrderConfirmationScreen } from "./src/screens/OrderConfirmationScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { PaymentStatusScreen } from "./src/screens/PaymentStatusScreen";
import { PreferencesScreen } from "./src/screens/PreferencesScreen";
import { ProductDetailsScreen } from "./src/screens/ProductDetailsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { ReturnRequestScreen } from "./src/screens/ReturnRequestScreen";
import { SavedAddressesScreen } from "./src/screens/SavedAddressesScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { WishlistScreen } from "./src/screens/WishlistScreen";

type ScreenState =
  | "splash"
  | "onboarding"
  | "login"
  | "forgot_password"
  | "register"
  | "b2b_register"
  | "b2b_status"
  | "b2b_quick_order"
  | "b2b_credit_ledger"
  | "home"
  | "catalog"
  | "product_details"
  | "wishlist"
  | "profile"
  | "edit_profile"
  | "saved_addresses"
  | "help_support"
  | "preferences"
  | "notifications"
  | "cart"
  | "checkout"
  | "payment_status"
  | "order_confirmation"
  | "orders"
  | "cancel_order"
  | "return_request";

export default function App() {
  const [screen, setScreen] = useState<ScreenState>("splash");
  const [currentUser, setCurrentUser] = useState<MobileUser | null>(null);
  const [accessToken, setAccessToken] = useState<string>("");
  const [b2bSummary, setB2bSummary] = useState<B2BApplicationSummary | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<HomeProductCard[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<HomeProductCard | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [lastOrder, setLastOrder] = useState<OrderConfirmationSummary | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderConfirmationSummary | null>(null);
  const [orders, setOrders] = useState<OrderConfirmationSummary[]>([]);
  const [notifications, setNotifications] = useState<MobileNotificationItem[]>([]);

  useEffect(() => {
    if (screen !== "splash") return;
    let active = true;
    const timer = setTimeout(async () => {
      const saved = await loadMobileSession();
      if (!active) return;
      if (saved?.user) {
        setCurrentUser(saved.user);
        setAccessToken(saved.accessToken ?? "");
        setScreen("home");
      } else {
        setScreen("onboarding");
      }
    }, 1500);
    return () => {
      active = false;
      clearTimeout(timer);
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
    void saveMobileSession({
      accessToken: nextAccess,
      refreshToken: nextRefresh,
      user,
    });
    setScreen("home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAccessToken("");
    setCartItems([]);
    setWishlistItems([]);
    void clearMobileSession();
    setScreen("login");
  };

  const handleAddToCart = (product: HomeProductCard, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const handleUpdateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, quantity: nextQty } : i
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleToggleWishlist = (product: HomeProductCard) => {
    setWishlistItems((prev) => {
      const exists = prev.some((i) => i.id === product.id);
      return exists ? prev.filter((i) => i.id !== product.id) : [...prev, product];
    });
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen === "splash" && <SplashScreen />}
      {screen === "onboarding" && (
        <OnboardingScreen onFinish={() => setScreen("login")} />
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
        <ForgotPasswordScreen onBack={() => setScreen("login")} />
      )}
      {screen === "register" && (
        <RegisterScreen
          onBack={() => setScreen("login")}
          onRegistered={handleLoginSuccess}
          onSwitchToB2B={() => setScreen("b2b_register")}
        />
      )}
      {screen === "b2b_register" && (
        <B2BRegistrationScreen
          accessToken={accessToken}
          onBack={() => setScreen("login")}
          onSubmitted={(summary) => {
            setB2bSummary(summary);
            setCurrentUser({
              id: "b2b-applicant-session",
              fullName: summary.businessName,
              email: "",
              mobileNumber: "",
              customerType: "B2B_APPLICANT",
              businessName: summary.businessName,
            });
            setScreen("b2b_status");
          }}
        />
      )}
      {screen === "b2b_status" && b2bSummary && (
        <B2BApplicationStatusScreen
          application={b2bSummary}
          onBrowseRetail={() => setScreen("home")}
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
          onOpenCatalog={() => setScreen("catalog")}
          onOpenWishlist={() => setScreen("wishlist")}
          onOpenProfile={() => setScreen("profile")}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setScreen("product_details");
          }}
          cartCountOverride={cartItems.reduce((s, i) => s + i.quantity, 0)}
          wishlistCountOverride={wishlistItems.length}
        />
      )}
      {screen === "catalog" && currentUser && (
        <CatalogScreen
          customerType={currentUser.customerType}
          onBack={() => setScreen("home")}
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
          onBack={() => setScreen("catalog")}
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
          onBack={() => setScreen("home")}
          onRemove={(id) =>
            setWishlistItems((prev) => prev.filter((i) => i.id !== id))
          }
          onMoveToCart={(p) => {
            handleAddToCart(p, 1);
            setWishlistItems((prev) => prev.filter((i) => i.id !== p.id));
            setScreen("cart");
          }}
        />
      )}
      {screen === "profile" && currentUser && (
        <ProfileScreen
          user={currentUser}
          addresses={addresses}
          onBack={() => setScreen("home")}
          onAddAddress={(addr) => setAddresses((prev) => [...prev, addr])}
          onOpenB2BStatus={() => {
            if (b2bSummary) {
              setScreen("b2b_status");
            } else {
              setScreen("b2b_register");
            }
          }}
          onOpenNotifications={() => setScreen("notifications")}
          onOpenQuickOrder={() => setScreen("b2b_quick_order")}
          onOpenCreditLedger={() => setScreen("b2b_credit_ledger")}
          onOpenSavedAddresses={() => setScreen("saved_addresses")}
          onOpenEditProfile={() => setScreen("edit_profile")}
          onOpenHelpSupport={() => setScreen("help_support")}
          onOpenPreferences={() => setScreen("preferences")}
          onLogout={handleLogout}
        />
      )}
      {screen === "edit_profile" && currentUser && (
        <EditProfileScreen
          user={currentUser}
          onBack={() => setScreen("profile")}
          onSave={(updated) => {
            setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev));
            setScreen("profile");
          }}
        />
      )}
      {screen === "help_support" && (
        <HelpSupportScreen
          onBack={() => setScreen("profile")}
          onOpenReturnRequest={() => setScreen("return_request")}
          onOpenB2BStatus={() => setScreen(b2bSummary ? "b2b_status" : "b2b_register")}
        />
      )}
      {screen === "preferences" && (
        <PreferencesScreen
          onBack={() => setScreen("profile")}
          onLogout={handleLogout}
        />
      )}
      {screen === "saved_addresses" && currentUser && (
        <SavedAddressesScreen
          addresses={addresses}
          onBack={() => setScreen("profile")}
          onAddAddress={(addr) => setAddresses((prev) => [...prev, addr])}
        />
      )}
      {screen === "notifications" && (
        <NotificationsScreen
          notifications={notifications}
          onBack={() => setScreen("profile")}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
          }
        />
      )}
      {screen === "b2b_quick_order" && currentUser && (
        <B2BQuickOrderScreen
          customerType={currentUser.customerType}
          onBack={() => setScreen("profile")}
          onSubmitLines={() => setScreen("cart")}
        />
      )}
      {screen === "b2b_credit_ledger" && currentUser && (
        <B2BCreditLedgerScreen
          businessName={currentUser.fullName}
          b2bSummary={b2bSummary}
          onBack={() => setScreen("profile")}
        />
      )}
      {screen === "return_request" && lastOrder && (
        <ReturnRequestScreen
          orderNumber={lastOrder.orderNumber}
          onBack={() => setScreen("orders")}
          onSubmitReturn={() => setScreen("orders")}
        />
      )}
      {screen === "cart" && currentUser && (
        <CartScreen
          items={cartItems}
          customerType={currentUser.customerType}
          onBack={() => setScreen("home")}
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
          onBack={() => setScreen("cart")}
          onOrderPlaced={(summary) => {
            setLastOrder(summary);
            setOrders((prev) => [summary, ...prev]);
            setCartItems([]);
            setScreen("order_confirmation");
          }}
        />
      )}
      {screen === "order_confirmation" && lastOrder && (
        <OrderConfirmationScreen
          order={lastOrder}
          onContinueShopping={() => setScreen("home")}
        />
      )}
      {screen === "orders" && (
        <OrdersScreen
          orders={orders}
          onBack={() => setScreen("home")}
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
          onBack={() => setScreen("orders")}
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
          onBack={() => setScreen("orders")}
          onRetryPayment={() => setScreen("checkout")}
          onCheckOrders={() => setScreen("orders")}
        />
      )}
    </SafeAreaProvider>
  );
}
