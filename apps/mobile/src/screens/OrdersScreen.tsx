import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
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
import { OrderConfirmationSummary } from "../lib/cart";
import { formatINR } from "../lib/home";
import { COLORS } from "../theme/colors";

interface OrdersScreenProps {
  orders: OrderConfirmationSummary[];
  onBack: () => void;
  onRefresh?: () => Promise<void> | void;
  onTrackOrder?: (order: OrderConfirmationSummary) => void;
  onCancelOrder?: (order: OrderConfirmationSummary) => void;
  onReturnOrder?: (order: OrderConfirmationSummary) => void;
}

const TRACKING_STEPS = [
  "Order Placed",
  "Payment Confirmed",
  "Packed at Warehouse",
  "Out for Delivery",
  "Delivered",
];

export function OrdersScreen({
  orders,
  onBack,
  onRefresh,
  onTrackOrder,
  onCancelOrder,
  onReturnOrder,
}: OrdersScreenProps) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>My Orders &amp; Tracking</Text>
          <Text style={styles.headerSub}>{orders.length} recent orders</Text>
        </View>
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
              colors={[COLORS.primary]}
            />
          ) : undefined
        }
      >
        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No orders placed yet</Text>
            <Text style={styles.emptySub}>
              Once you place an order, live status milestones and Cashfree payment confirmation will appear here.
            </Text>
            <Pressable onPress={onBack} style={styles.browseBtn}>
              <Text style={styles.browseBtnText}>Explore Spare Parts</Text>
            </Pressable>
          </View>
        ) : (
          orders.map((order) => (
            <View key={order.orderNumber} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View style={styles.orderHeaderLeft}>
                  <View style={styles.orderThumbBox}>
                    {order.previewImageUrl ? (
                      <Image
                        source={{ uri: order.previewImageUrl }}
                        style={styles.orderThumb}
                        resizeMode="contain"
                        accessibilityLabel={order.previewTitle ?? order.orderNumber}
                      />
                    ) : (
                      <FontAwesome5
                        name="box-open"
                        size={18}
                        color={COLORS.primary}
                      />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderNum}>#{order.orderNumber}</Text>
                    {order.previewTitle ? (
                      <Text style={styles.orderProductTitle} numberOfLines={1}>
                        {order.previewTitle}
                      </Text>
                    ) : null}
                    <Text style={styles.orderMeta}>
                      {order.itemCount} units · {formatINR(order.totals.totalAmount)}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.badge,
                    order.paymentStatus === "CANCELLATION_PENDING" ||
                    order.paymentStatus === "CANCELLED"
                      ? styles.badgeWarn
                      : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      order.paymentStatus === "CANCELLATION_PENDING" ||
                      order.paymentStatus === "CANCELLED"
                        ? styles.badgeWarnText
                        : null,
                    ]}
                  >
                    {order.paymentStatus === "CANCELLATION_PENDING"
                      ? "Cancellation Pending"
                      : order.paymentStatus === "CANCELLED"
                        ? "Cancelled"
                        : order.paymentStatus}
                  </Text>
                </View>
              </View>

              <View style={styles.timeline}>
                {TRACKING_STEPS.map((step, idx) => {
                  const active = idx === 0;
                  return (
                    <View key={step} style={styles.timelineRow}>
                      <Text
                        style={[
                          styles.dot,
                          active ? styles.dotActive : styles.dotIdle,
                        ]}
                      >
                        {active ? "●" : "○"}
                      </Text>
                      <Text
                        style={[
                          styles.stepLabel,
                          active ? styles.stepActive : styles.stepIdle,
                        ]}
                      >
                        {step}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {(onTrackOrder || onCancelOrder || onReturnOrder) ? (
                <View style={styles.actionRow}>
                  {onTrackOrder ? (
                    <Pressable
                      onPress={() => onTrackOrder(order)}
                      style={styles.returnActionBtn}
                    >
                      <Text style={styles.returnActionText}>Track Order</Text>
                    </Pressable>
                  ) : null}
                  {onCancelOrder &&
                  order.paymentStatus !== "CANCELLED" &&
                  order.paymentStatus !== "CANCELLATION_PENDING" ? (
                    <Pressable
                      onPress={() => onCancelOrder(order)}
                      style={styles.cancelActionBtn}
                    >
                      <Text style={styles.cancelActionText}>Cancel Order</Text>
                    </Pressable>
                  ) : null}
                  {onReturnOrder ? (
                    <Pressable
                      onPress={() => onReturnOrder(order)}
                      style={styles.returnActionBtn}
                    >
                      <Text style={styles.returnActionText}>Request Return</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, color: COLORS.onSurface, fontWeight: "700" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 19,
  },
  browseBtn: {
    marginTop: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  browseBtnText: { color: COLORS.onPrimary, fontSize: 13, fontWeight: "700" },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 12,
  },
  cancelActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelActionText: { fontSize: 12, fontWeight: "700", color: COLORS.error },
  badgeWarn: { backgroundColor: "#FEF3C7" },
  badgeWarnText: { color: "#9A5B00" },
  returnActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  returnActionText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  orderHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  orderThumbBox: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  orderThumb: {
    width: "100%",
    height: "100%",
  },
  orderProductTitle: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  orderNum: { fontSize: 15, fontWeight: "800", color: COLORS.primary },
  orderMeta: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  badge: {
    backgroundColor: COLORS.warningContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  timeline: { gap: 8 },
  timelineRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { fontSize: 14 },
  dotActive: { color: COLORS.primary },
  dotIdle: { color: COLORS.onSurfaceVariant },
  stepLabel: { fontSize: 13 },
  stepActive: { color: COLORS.onSurface, fontWeight: "700" },
  stepIdle: { color: COLORS.onSurfaceVariant },
});
