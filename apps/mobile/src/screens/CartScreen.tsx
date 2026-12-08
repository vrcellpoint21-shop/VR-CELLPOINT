import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../lib/safe-area";
import { CustomerType } from "../lib/auth";
import { CartItem, calculateCartTotals } from "../lib/cart";
import { formatINR, getApplicablePrice } from "../lib/home";
import { COLORS } from "../theme/colors";

interface CartScreenProps {
  items: CartItem[];
  customerType: CustomerType;
  onBack: () => void;
  onUpdateQuantity: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartScreen({
  items,
  customerType,
  onBack,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartScreenProps) {
  const insets = useSafeAreaInsets();
  const totals = calculateCartTotals({ items, customerType });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Shopping Cart</Text>
          <Text style={styles.headerSub}>
            {items.reduce((sum, i) => sum + i.quantity, 0)} items
          </Text>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Your shopping cart is empty</Text>
            <Text style={styles.emptySub}>
              Browse mobile spare parts on Home and add displays, batteries, or boards to get started.
            </Text>
            <Pressable onPress={onBack} style={styles.browseBtn}>
              <Text style={styles.browseBtnText}>Browse Spare Parts</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {items.map((item) => {
              const unitPrice = getApplicablePrice(item.product, customerType);
              return (
                <View key={item.product.id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={styles.itemImageBox}>
                      {item.product.imageUrl ? (
                        <Image
                          source={{ uri: item.product.imageUrl }}
                          style={styles.itemImage}
                          resizeMode="contain"
                          accessibilityLabel={item.product.name}
                        />
                      ) : (
                        <FontAwesome5
                          name="microchip"
                          size={22}
                          color={COLORS.onSurfaceVariant}
                        />
                      )}
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemSku}>{item.product.sku}</Text>
                      <Text style={styles.itemName}>{item.product.name}</Text>
                      <Text style={styles.itemCompat}>
                        {item.product.compatibility}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => onRemoveItem(item.product.id)}
                      hitSlop={8}
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </Pressable>
                  </View>

                  <View style={styles.itemFooter}>
                    <Text style={styles.itemPrice}>
                      {formatINR(unitPrice * item.quantity)}
                    </Text>

                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() =>
                          onUpdateQuantity(item.product.id, item.quantity - 1)
                        }
                        style={styles.stepperBtn}
                      >
                        <Text style={styles.stepperGlyph}>−</Text>
                      </Pressable>
                      <Text style={styles.stepperValue}>{item.quantity}</Text>
                      <Pressable
                        onPress={() =>
                          onUpdateQuantity(item.product.id, item.quantity + 1)
                        }
                        style={styles.stepperBtn}
                      >
                        <Text style={styles.stepperGlyph}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Price Breakdown</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {formatINR(totals.subtotal)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimated GST (18%)</Text>
                <Text style={styles.summaryValue}>
                  {formatINR(totals.taxAmount)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Shipping</Text>
                <Text style={styles.summaryValue}>
                  {totals.shippingCharge === 0
                    ? "FREE"
                    : formatINR(totals.shippingCharge)}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.totalValue}>
                  {formatINR(totals.totalAmount)}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {items.length > 0 ? (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
          ]}
        >
          <View>
            <Text style={styles.bottomLabel}>Total</Text>
            <Text style={styles.bottomAmount}>
              {formatINR(totals.totalAmount)}
            </Text>
          </View>
          <Pressable
            onPress={onProceedToCheckout}
            disabled={items.some(
              (i) => i.product.stockQty <= 0 || i.quantity > i.product.stockQty
            )}
            style={[
              styles.checkoutBtn,
              items.some(
                (i) => i.product.stockQty <= 0 || i.quantity > i.product.stockQty
              )
                ? styles.checkoutBtnDisabled
                : null,
            ]}
          >
            <Text style={styles.checkoutBtnText}>
              {items.some(
                (i) => i.product.stockQty <= 0 || i.quantity > i.product.stockQty
              )
                ? "Fix Stock Issues"
                : "Proceed to Checkout →"}
            </Text>
          </Pressable>
        </View>
      ) : null}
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
  scrollContent: { padding: 16, gap: 12, paddingBottom: 28 },
  noticeCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
    lineHeight: 17,
  },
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
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  itemImageBox: {
    width: 68,
    height: 68,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  itemImage: {
    width: "100%",
    height: "100%",
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  itemInfo: { flex: 1, gap: 2 },
  itemSku: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  itemName: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  itemCompat: { fontSize: 12, color: COLORS.onSurfaceVariant },
  removeText: { fontSize: 12, fontWeight: "700", color: COLORS.error },
  itemFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemPrice: { fontSize: 16, fontWeight: "800", color: COLORS.onSurface },
  stockWarnText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    color: "#BA1A1A",
  },
  priceNoticeText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    color: "#1D4ED8",
  },
  checkoutBtnDisabled: { opacity: 0.5 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  stepperBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  stepperGlyph: { fontSize: 16, fontWeight: "700", color: COLORS.primary },
  stepperValue: {
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryLabel: { fontSize: 13, color: COLORS.onSurfaceVariant },
  summaryValue: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
    marginTop: 4,
  },
  totalLabel: { fontSize: 15, fontWeight: "800", color: COLORS.onSurface },
  totalValue: { fontSize: 16, fontWeight: "800", color: COLORS.primary },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bottomLabel: { fontSize: 11, color: COLORS.onSurfaceVariant },
  bottomAmount: { fontSize: 17, fontWeight: "800", color: COLORS.onSurface },
  checkoutBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  checkoutBtnText: { color: COLORS.onPrimary, fontSize: 14, fontWeight: "700" },
});
