import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OrderConfirmationSummary } from "../../cart/services/cart";
import { formatINR } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";

interface OrdersScreenProps {
  orders: OrderConfirmationSummary[];
  cartCount?: number;
  wishlistCount?: number;
  onBack: () => void;
  onOpenWishlist?: () => void;
  onOpenCart?: () => void;
  onRefresh?: () => Promise<void> | void;
  onTrackOrder?: (order: OrderConfirmationSummary) => void;
  onCancelOrder?: (order: OrderConfirmationSummary) => void;
  onReturnOrder?: (order: OrderConfirmationSummary) => void;
}

type OrderFilterTab = "all" | "in_progress" | "delivered" | "returns";

const TRACKING_STEPS = [
  { label: "Order\nPlaced", icon: "box" },
  { label: "Payment\nConfirmed", icon: "credit-card" },
  { label: "Packed at\nWarehouse", icon: "box-open" },
  { label: "Out for\nDelivery", icon: "truck" },
  { label: "Delivered", icon: "check" },
] as const;

const MAGENTA = COLORS.primary;
const SOFT_PINK = COLORS.surfaceContainer;

function getStepIndex(order: OrderConfirmationSummary): number {
  const s = (order.status ?? "").toUpperCase();
  if (s === "DELIVERED") return 4;
  if (s === "OUT_FOR_DELIVERY") return 3;
  if (s === "PACKED" || s === "PROCESSING" || s === "SHIPPED" || s === "DISPATCHED") return 2;
  if (s === "CONFIRMED" || order.paymentStatus === "SUCCESS") return 1;
  return 0;
}

function getStatusPill(order: OrderConfirmationSummary): {
  label: string;
  bg: string;
  fg: string;
} {
  const s = (order.status ?? "").toUpperCase();
  if (order.paymentStatus === "CANCELLATION_PENDING") {
    return { label: "Cancelling", bg: "#FEF3C7", fg: "#B45309" };
  }
  if (s === "CANCELLED" || order.paymentStatus === "CANCELLED") {
    return { label: "Cancelled", bg: "#FEE2E2", fg: "#B91C1C" };
  }
  if (s === "DELIVERED") {
    return { label: "Delivered", bg: "#DCFCE7", fg: "#15803D" };
  }
  if (s === "OUT_FOR_DELIVERY") {
    return { label: "Out for Delivery", bg: "#DBEAFE", fg: "#1D4ED8" };
  }
  if (s === "SHIPPED" || s === "DISPATCHED") {
    return { label: "Shipped", bg: "#DBEAFE", fg: "#1D4ED8" };
  }
  if (s === "PACKED" || s === "PROCESSING") {
    return { label: "Packed", bg: COLORS.primaryContainer, fg: COLORS.primary };
  }
  if (s === "CONFIRMED" || order.paymentStatus === "SUCCESS") {
    return { label: "Confirmed", bg: "#DCFCE7", fg: "#15803D" };
  }
  return { label: "Initiated", bg: "#FEF3C7", fg: "#92400E" };
}

export function OrdersScreen({
  orders,
  cartCount = 0,
  wishlistCount = 0,
  onBack,
  onOpenWishlist,
  onOpenCart,
  onRefresh,
  onTrackOrder,
  onCancelOrder,
  onReturnOrder,
}: OrdersScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<OrderFilterTab>("all");
  const [copiedOrder, setCopiedOrder] = useState<string | null>(null);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopyOrder = (orderNumber: string) => {
    setCopiedOrder(orderNumber);
    setTimeout(() => {
      setCopiedOrder((curr) => (curr === orderNumber ? null : curr));
    }, 1500);
  };

  const counts = useMemo(() => {
    let delivered = 0;
    let returns = 0;
    let inProgress = 0;
    for (const o of orders) {
      const s = (o.status ?? "").toUpperCase();
      if (s === "DELIVERED") delivered += 1;
      else if (
        s === "CANCELLED" ||
        s === "REFUNDED" ||
        o.paymentStatus === "CANCELLED" ||
        o.paymentStatus === "CANCELLATION_PENDING"
      ) {
        returns += 1;
      } else {
        inProgress += 1;
      }
    }
    return { all: orders.length, inProgress, delivered, returns };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (activeTab === "all") return orders;
    return orders.filter((o) => {
      const s = (o.status ?? "").toUpperCase();
      const isCancelled =
        s === "CANCELLED" ||
        s === "REFUNDED" ||
        o.paymentStatus === "CANCELLED" ||
        o.paymentStatus === "CANCELLATION_PENDING";
      if (activeTab === "delivered") return s === "DELIVERED";
      if (activeTab === "returns") return isCancelled;
      return !isCancelled && s !== "DELIVERED";
    });
  }, [orders, activeTab]);

  const filterPills: Array<{
    key: OrderFilterTab;
    label: string;
    icon: string;
  }> = [
    { key: "all", label: `All Orders (${counts.all})`, icon: "cube" },
    { key: "in_progress", label: `In Progress (${counts.inProgress})`, icon: "truck" },
    { key: "delivered", label: `Delivered (${counts.delivered})`, icon: "check-circle" },
    { key: "returns", label: `Returns (${counts.returns})`, icon: "undo" },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top App Bar */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>My Orders &amp; Tracking</Text>
          <Text style={styles.headerSub}>{orders.length} recent orders</Text>
        </View>
        <View style={styles.headerActions}>
          {onOpenWishlist ? (
            <Pressable
              onPress={onOpenWishlist}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Wishlist"
            >
              <FontAwesome5 name="heart" size={17} color={COLORS.onSurface} />
              {wishlistCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Cart"
            >
              <FontAwesome5 name="shopping-cart" size={17} color={COLORS.onSurface} />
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

      {/* Filter Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {filterPills.map((pill) => {
            const active = activeTab === pill.key;
            return (
              <Pressable
                key={pill.key}
                onPress={() => setActiveTab(pill.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <FontAwesome5
                  name={pill.icon}
                  size={12}
                  color={active ? "#FFFFFF" : MAGENTA}
                />
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              colors={[MAGENTA]}
            />
          ) : undefined
        }
      >
        {visibleOrders.length === 0 ? (
          <View style={styles.emptyCard}>
            <FontAwesome5 name="box-open" size={32} color={MAGENTA} />
            <Text style={styles.emptyTitle}>
              {orders.length === 0 ? "No orders placed yet" : "No orders in this filter"}
            </Text>
            <Text style={styles.emptySub}>
              {orders.length === 0
                ? "Once you place an order, live status milestones and Cashfree payment confirmation will appear here."
                : "Try switching tabs above to view other orders."}
            </Text>
            <Pressable onPress={onBack} style={styles.browseBtn}>
              <Text style={styles.browseBtnText}>Explore Spare Parts</Text>
            </Pressable>
          </View>
        ) : (
          visibleOrders.map((order) => {
            const currentStep = getStepIndex(order);
            const pill = getStatusPill(order);
            const isCancelled =
              order.status === "CANCELLED" ||
              order.paymentStatus === "CANCELLED" ||
              order.paymentStatus === "CANCELLATION_PENDING";

            return (
              <View key={order.orderNumber} style={styles.orderCard}>
                {/* Card Top Info */}
                <View style={styles.orderHeader}>
                  <View style={styles.orderThumbBox}>
                    {order.previewImageUrl ? (
                      <Image
                        source={{ uri: order.previewImageUrl }}
                        style={styles.orderThumb}
                        resizeMode="contain"
                        accessibilityLabel={order.previewTitle ?? order.orderNumber}
                      />
                    ) : (
                      <FontAwesome5 name="box-open" size={20} color={MAGENTA} />
                    )}
                  </View>

                  <View style={styles.orderInfoCol}>
                    <View style={styles.orderNumRow}>
                      <Text style={styles.orderNum} numberOfLines={1}>
                        #{order.orderNumber}
                      </Text>
                      <Pressable
                        onPress={() => handleCopyOrder(order.orderNumber)}
                        hitSlop={8}
                        accessibilityLabel="Copy order number"
                      >
                        {copiedOrder === order.orderNumber ? (
                          <Text style={styles.copiedText}>Copied</Text>
                        ) : (
                          <FontAwesome5 name="copy" size={12} color={MAGENTA} />
                        )}
                      </Pressable>
                    </View>
                    {order.previewTitle ? (
                      <Text style={styles.orderProductTitle} numberOfLines={1}>
                        {order.previewTitle}
                      </Text>
                    ) : null}
                    <Text style={styles.orderMeta}>
                      {`Qty: ${order.itemCount} units  |  Total: ${formatINR(order.totals.totalAmount)}`}
                    </Text>
                  </View>

                  <View style={[styles.badge, { backgroundColor: pill.bg }]}>
                    <FontAwesome5 name="box" size={10} color={pill.fg} />
                    <Text style={[styles.badgeText, { color: pill.fg }]}>
                      {pill.label}
                    </Text>
                  </View>
                </View>

                {/* 5-Step Horizontal Stepper */}
                <View style={styles.stepperRow}>
                  {TRACKING_STEPS.map((step, idx) => {
                    const completed = !isCancelled && idx <= currentStep;
                    const lineActive = !isCancelled && idx < currentStep;
                    return (
                      <View key={step.label} style={styles.stepCol}>
                        <View style={styles.stepTop}>
                          <View
                            style={[
                              styles.stepLineLeft,
                              idx === 0 && styles.stepLineHidden,
                              !isCancelled && idx <= currentStep && styles.stepLineActive,
                            ]}
                          />
                          <View
                            style={[
                              styles.stepCircle,
                              completed ? styles.stepCircleActive : styles.stepCircleIdle,
                            ]}
                          >
                            <FontAwesome5
                              name={step.icon}
                              size={11}
                              color={completed ? "#FFFFFF" : "#94A3B8"}
                            />
                          </View>
                          <View
                            style={[
                              styles.stepLineRight,
                              idx === TRACKING_STEPS.length - 1 && styles.stepLineHidden,
                              lineActive && styles.stepLineActive,
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.stepLabel,
                            completed ? styles.stepLabelActive : styles.stepLabelIdle,
                          ]}
                        >
                          {step.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Action Buttons */}
                {(onTrackOrder || onCancelOrder || onReturnOrder) ? (
                  <View style={styles.actionRow}>
                    {onTrackOrder ? (
                      <Pressable
                        onPress={() => onTrackOrder(order)}
                        style={styles.trackBtn}
                      >
                        <FontAwesome5 name="truck" size={12} color="#FFFFFF" />
                        <Text style={styles.trackBtnText}>Track Order</Text>
                      </Pressable>
                    ) : null}
                    {onCancelOrder && !isCancelled ? (
                      <Pressable
                        onPress={() => onCancelOrder(order)}
                        style={styles.outlineActionBtn}
                      >
                        <FontAwesome5 name="times-circle" size={12} color={MAGENTA} />
                        <Text style={styles.outlineActionText}>Cancel Order</Text>
                      </Pressable>
                    ) : null}
                    {onReturnOrder ? (
                      <Pressable
                        onPress={() => onReturnOrder(order)}
                        style={styles.outlineActionBtn}
                      >
                        <FontAwesome5 name="undo" size={11} color={MAGENTA} />
                        <Text style={styles.outlineActionText}>Request Return</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: SOFT_PINK,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleCol: { flex: 1 },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 10,
  },
  tabsRow: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: SOFT_PINK,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  filterPillActive: {
    backgroundColor: MAGENTA,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  filterPillTextActive: {
    color: "#FFFFFF",
  },
  scroll: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: {
    padding: 14,
    gap: 14,
    paddingBottom: 28,
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 14,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  orderThumbBox: {
    width: 58,
    height: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  orderThumb: {
    width: "100%",
    height: "100%",
  },
  orderInfoCol: {
    flex: 1,
    gap: 3,
  },
  orderNumRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  orderNum: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  copiedText: {
    fontSize: 10,
    fontWeight: "700",
    color: MAGENTA,
  },
  orderProductTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  orderMeta: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 2,
  },
  stepCol: {
    flex: 1,
    alignItems: "center",
    gap: 5,
  },
  stepTop: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  stepLineLeft: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
  },
  stepLineRight: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
  },
  stepLineActive: {
    backgroundColor: MAGENTA,
  },
  stepLineHidden: {
    backgroundColor: "transparent",
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  stepCircleActive: {
    backgroundColor: MAGENTA,
    borderColor: MAGENTA,
  },
  stepCircleIdle: {
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1",
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 13,
  },
  stepLabelActive: {
    color: MAGENTA,
    fontWeight: "700",
  },
  stepLabelIdle: {
    color: COLORS.onSurfaceVariant,
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
  },
  trackBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: MAGENTA,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  trackBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  outlineActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  outlineActionText: {
    color: MAGENTA,
    fontSize: 11,
    fontWeight: "700",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 28,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  emptySub: { fontSize: 13, color: COLORS.onSurfaceVariant, textAlign: "center", lineHeight: 19 },
  browseBtn: {
    marginTop: 6,
    backgroundColor: MAGENTA,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  browseBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
