import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import { MobileUser } from "./src/lib/auth";
import { B2BApplicationSummary } from "./src/lib/b2b";
import { CartItem, OrderConfirmationSummary } from "./src/lib/cart";
import { B2BApplicationStatusScreen } from "./src/screens/B2BApplicationStatusScreen";
import { B2BRegistrationScreen } from "./src/screens/B2BRegistrationScreen";
import { CartScreen } from "./src/screens/CartScreen";
import { CheckoutScreen } from "./src/screens/CheckoutScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { OrderConfirmationScreen } from "./src/screens/OrderConfirmationScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { SplashScreen } from "./src/screens/SplashScreen";

type ScreenState =
  | "splash"
  | "login"
  | "b2b_register"
  | "b2b_status"
  | "home"
  | "cart"
  | "checkout"
  | "order_confirmation"
  | "orders";

export default function App() {
  const [screen, setScreen] = useState<ScreenState>("splash");
  const [currentUser, setCurrentUser] = useState<MobileUser | null>(null);
  const [b2bSummary, setB2bSummary] = useState<B2BApplicationSummary | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [lastOrder, setLastOrder] = useState<OrderConfirmationSummary | null>(null);
  const [orders, setOrders] = useState<OrderConfirmationSummary[]>([]);

  useEffect(() => {
    if (screen !== "splash") return;
    const timer = setTimeout(() => {
      setScreen("login");
    }, 1500);
    return () => clearTimeout(timer);
  }, [screen]);

  const handleLoginSuccess = (user: MobileUser) => {
    setCurrentUser(user);
    setScreen("home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCartItems([]);
    setScreen("login");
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

  const safeMetrics = initialWindowMetrics ?? {
    frame: { x: 0, y: 0, width: 0, height: 0 },
    insets: { top: 24, left: 0, right: 0, bottom: 0 },
  };

  return (
    <SafeAreaProvider
      initialMetrics={safeMetrics}
      style={{ flex: 1, backgroundColor: "#F7F2FC" }}
    >
      <StatusBar style="dark" />
      {screen === "splash" && <SplashScreen />}
      {screen === "login" && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onPressRegister={(mode) => {
            if (mode === "B2B") {
              setScreen("b2b_register");
            }
          }}
        />
      )}
      {screen === "b2b_register" && (
        <B2BRegistrationScreen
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
          onLogout={handleLogout}
          onOpenCart={() => setScreen("cart")}
          onOpenOrders={() => setScreen("orders")}
          cartCountOverride={cartItems.reduce((s, i) => s + i.quantity, 0)}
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
        <OrdersScreen orders={orders} onBack={() => setScreen("home")} />
      )}
    </SafeAreaProvider>
  );
}
