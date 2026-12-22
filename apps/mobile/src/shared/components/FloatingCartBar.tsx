import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CustomerType, canViewWholesalePrice } from "../../features/auth/services/auth";
import {
  HomeProductCard,
  formatINR,
  getApplicablePrice,
} from "../../features/home/services/home";
import { resolveMobileMediaUrl } from "../api/client";
import { COLORS } from "../theme/colors";

interface FloatingCartBarProps {
  cartItems: Array<{ product: HomeProductCard; quantity: number }>;
  customerType: CustomerType;
  onUpdateCartQty: (productId: string, nextQty: number) => void;
  onOpenCart: () => void;
  bottomOffset?: number;
}

function resolveItemUnitPrice(
  product: HomeProductCard,
  _quantity: number,
  customerType: CustomerType
): number {
  return getApplicablePrice(product, customerType);
}

export function FloatingCartBar({
  cartItems,
  customerType,
  onUpdateCartQty,
  onOpenCart,
  bottomOffset = 8,
}: FloatingCartBarProps) {
  const [miniCartOpen, setMiniCartOpen] = useState(false);

  const { itemCount, totalAmount } = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const item of cartItems) {
      count += item.quantity;
      total +=
        resolveItemUnitPrice(item.product, item.quantity, customerType) *
        item.quantity;
    }
    return { itemCount: count, totalAmount: total };
  }, [cartItems, customerType]);

  if (itemCount <= 0) return null;

  return (
    <>
      <View style={[styles.wrap, { marginBottom: bottomOffset }]}>
        <Pressable
          onPress={() => setMiniCartOpen(true)}
          style={styles.bar}
          accessibilityLabel="Open Mini Cart"
        >
          <View style={styles.left}>
            <View style={styles.iconWrap}>
              <FontAwesome5 name="shopping-cart" size={14} color="#FFFFFF" />
            </View>
            <View style={styles.summaryTextWrap}>
              <Text style={styles.title} numberOfLines={1}>
                {itemCount} {itemCount === 1 ? "Item" : "Items"} ·{" "}
                {formatINR(totalAmount)}
              </Text>
              <Text style={styles.sub} numberOfLines={1}>
                Tap to edit mini-cart
              </Text>
            </View>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              setMiniCartOpen(false);
              onOpenCart();
            }}
            style={styles.ctaPill}
            accessibilityLabel="View Cart"
          >
            <Text style={styles.ctaText}>View Cart</Text>
            <FontAwesome5 name="arrow-right" size={10} color={COLORS.primary} />
          </Pressable>
        </Pressable>
      </View>

      {/* Mini-Cart Modal */}
      <Modal
        visible={miniCartOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMiniCartOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setMiniCartOpen(false)}
        >
          <Pressable
            style={styles.modalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Mini Cart ({itemCount} {itemCount === 1 ? "Item" : "Items"})
                </Text>
                <Text style={styles.modalSub}>
                  {canViewWholesalePrice(customerType)
                    ? "B2B Wholesale Pricing Applied"
                    : "B2C Retail Pricing"}
                </Text>
              </View>
              <Pressable
                onPress={() => setMiniCartOpen(false)}
                style={styles.closeBtn}
                accessibilityLabel="Close Mini Cart"
              >
                <FontAwesome5 name="times" size={14} color={COLORS.onSurface} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.itemsScroll}
              contentContainerStyle={styles.itemsScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {cartItems.map(({ product, quantity }) => {
                const unitPrice = resolveItemUnitPrice(
                  product,
                  quantity,
                  customerType
                );
                const imgUrl = resolveMobileMediaUrl(product.imageUrl);
                const atStockLimit =
                  product.stockQty > 0 && quantity >= product.stockQty;

                return (
                  <View key={product.id} style={styles.itemRow}>
                    <View style={styles.itemThumbWrap}>
                      {imgUrl ? (
                        <Image
                          source={{ uri: imgUrl }}
                          style={styles.itemThumb}
                          resizeMode="contain"
                        />
                      ) : (
                        <FontAwesome5
                          name="microchip"
                          size={16}
                          color={COLORS.outlineVariant}
                        />
                      )}
                    </View>

                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {product.name}
                      </Text>
                      <Text style={styles.itemMeta}>
                        {formatINR(unitPrice)} × {quantity} ={" "}
                        <Text style={styles.itemTotal}>
                          {formatINR(unitPrice * quantity)}
                        </Text>
                      </Text>
                      {atStockLimit ? (
                        <Text style={styles.stockCapText}>
                          Max stock reached ({product.stockQty})
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.itemControls}>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() =>
                            onUpdateCartQty(product.id, quantity - 1)
                          }
                          style={styles.stepperBtn}
                          accessibilityLabel="Decrease quantity"
                        >
                          <Text style={styles.stepperBtnText}>−</Text>
                        </Pressable>
                        <Text style={styles.stepperQty}>{quantity}</Text>
                        <Pressable
                          disabled={atStockLimit}
                          onPress={() =>
                            onUpdateCartQty(product.id, quantity + 1)
                          }
                          style={[
                            styles.stepperBtn,
                            atStockLimit && styles.stepperBtnDisabled,
                          ]}
                          accessibilityLabel="Increase quantity"
                        >
                          <Text style={styles.stepperBtnText}>+</Text>
                        </Pressable>
                      </View>
                      <Pressable
                        onPress={() => onUpdateCartQty(product.id, 0)}
                        style={styles.removeBtn}
                        accessibilityLabel="Remove item"
                      >
                        <FontAwesome5
                          name="trash"
                          size={12}
                          color={COLORS.error}
                        />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.footer}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Cart Subtotal</Text>
                <Text style={styles.totalValue}>{formatINR(totalAmount)}</Text>
              </View>
              <View style={styles.footerBtns}>
                <Pressable
                  onPress={() => setMiniCartOpen(false)}
                  style={styles.continueBtn}
                >
                  <Text style={styles.continueBtnText}>Continue Shopping</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMiniCartOpen(false);
                    onOpenCart();
                  }}
                  style={styles.checkoutBtn}
                >
                  <Text style={styles.checkoutBtnText}>View Cart</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingTop: 6,
    backgroundColor: "transparent",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: COLORS.onPrimaryContainer,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    gap: 10,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTextWrap: {
    flex: 1,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  sub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10.5,
  },
  ctaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  ctaText: {
    color: COLORS.primary,
    fontSize: 12.5,
    fontWeight: "800",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(18, 28, 44, 0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    maxHeight: "78%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  modalSub: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.primary,
    marginTop: 1,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  itemsScroll: {
    marginVertical: 8,
  },
  itemsScrollContent: {
    gap: 10,
    paddingVertical: 4,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    padding: 8,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  itemThumbWrap: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  itemThumb: {
    width: "100%",
    height: "100%",
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  itemMeta: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  itemTotal: {
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  stockCapText: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.warning,
  },
  itemControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },
  stepperBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepperBtnDisabled: {
    opacity: 0.4,
  },
  stepperBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.primary,
  },
  stepperQty: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
    minWidth: 18,
    textAlign: "center",
  },
  removeBtn: {
    padding: 6,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
    gap: 10,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  footerBtns: {
    flexDirection: "row",
    gap: 8,
  },
  continueBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  continueBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  checkoutBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    backgroundColor: COLORS.primary,
  },
  checkoutBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
