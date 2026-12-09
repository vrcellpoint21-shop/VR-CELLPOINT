import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OrderConfirmationSummary } from "../services/cart";
import { formatINR } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";

interface OrderConfirmationScreenProps {
  order: OrderConfirmationSummary;
  onContinueShopping: () => void;
}

export function OrderConfirmationScreen({
  order,
  onContinueShopping,
}: OrderConfirmationScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.stack}>
          <View style={styles.heroCard}>
            <View style={styles.checkCircle}>
              <Text style={styles.checkGlyph}>âœ“</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>Order Placed</Text>
            </View>
            <Text style={styles.title}>Thank You for Your Order!</Text>
            <Text style={styles.orderNum}>Order #{order.orderNumber}</Text>
            <Text style={styles.subtitle}>
              We have reserved your spare parts inventory and initiated{" "}
              {order.paymentMethod.replace("CASHFREE_", "Cashfree ")}.
            </Text>
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>Order Details</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Items</Text>
              <Text style={styles.value}>{order.itemCount} units</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Total Amount</Text>
              <Text style={styles.valueBold}>
                {formatINR(order.totals.totalAmount)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Deliver To</Text>
              <Text style={styles.valueRight}>
                {order.shippingAddress.recipientName}, {order.shippingAddress.city} -{" "}
                {order.shippingAddress.postalCode}
              </Text>
            </View>
          </View>
        </View>

        <Pressable onPress={onContinueShopping} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Continue Shopping</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: {
    flex: 1,
    justifyContent: "space-between",
    padding: 16,
    paddingVertical: 24,
  },
  stack: { gap: 16 },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 10,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.successContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  checkGlyph: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.onSuccessContainer,
  },
  statusPill: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  orderNum: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  subtitle: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 19,
  },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  detailTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  label: { fontSize: 13, color: COLORS.onSurfaceVariant },
  value: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  valueBold: { fontSize: 14, fontWeight: "800", color: COLORS.primary },
  valueRight: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
