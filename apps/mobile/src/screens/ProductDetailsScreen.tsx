import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomerType } from "../lib/auth";
import { HomeProductCard, formatINR, getApplicablePrice } from "../lib/home";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface ProductDetailsScreenProps {
  product: HomeProductCard;
  customerType: CustomerType;
  isWishlisted: boolean;
  onBack: () => void;
  onToggleWishlist: (product: HomeProductCard) => void;
  onAddToCart: (product: HomeProductCard, quantity: number) => void;
}

export function ProductDetailsScreen({
  product,
  customerType,
  isWishlisted,
  onBack,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailsScreenProps) {
  const insets = useSafeAreaInsets();
  const [quantity, setQuantity] = useState(1);
  const price = getApplicablePrice(product, customerType);
  const inStock = product.stockQty > 0;
  const hasMrpDiscount = Boolean(product.mrp && product.mrp > price);
  const discountPct = hasMrpDiscount && product.mrp
    ? Math.round(((product.mrp - price) / product.mrp) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {product.name}
        </Text>
        <Pressable
          onPress={() => onToggleWishlist(product)}
          style={styles.wishBtn}
          accessibilityLabel="Toggle Wishlist"
        >
          <FontAwesome5
            name="heart"
            solid={isWishlisted}
            size={16}
            color={isWishlisted ? COLORS.error : COLORS.onSurfaceVariant}
          />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.imagePlaceholder}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.productImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.imageFallback}>
              <FontAwesome5 name="microchip" size={42} color={COLORS.outline} />
            </View>
          )}
          <View style={styles.imageBadgeRow}>
            <Text style={styles.skuBadge}>{product.sku}</Text>
            {product.qualityGrade ? (
              <Text style={styles.gradeBadge}>{product.qualityGrade}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.brandText}>
            {product.brand} · {product.category}
          </Text>
          <Text style={styles.title}>{product.name}</Text>
          <View style={styles.priceRow}>
            <View style={styles.priceGroup}>
              <Text style={styles.price}>{formatINR(price)}</Text>
              {hasMrpDiscount && product.mrp ? (
                <>
                  <Text style={styles.mrpText}>{formatINR(product.mrp)}</Text>
                  {discountPct > 0 ? (
                    <Text style={styles.discountText}>{`${discountPct}% OFF`}</Text>
                  ) : null}
                </>
              ) : null}
            </View>
            <View style={[styles.stockPill, inStock ? styles.stockIn : styles.stockOut]}>
              <Text
                style={[
                  styles.stockText,
                  inStock ? styles.stockTextIn : styles.stockTextOut,
                ]}
              >
                {inStock ? `In Stock (${product.stockQty})` : "Out of Stock"}
              </Text>
            </View>
          </View>
          {product.offerText ? (
            <View style={styles.metaRow}>
              <FontAwesome5 name="tag" size={12} color={COLORS.primary} />
              <Text style={styles.offerText}>{product.offerText}</Text>
            </View>
          ) : null}
          {product.warrantyText ? (
            <View style={styles.metaRow}>
              <FontAwesome5 name="shield-alt" size={12} color={COLORS.success} />
              <Text style={styles.metaText}>{product.warrantyText}</Text>
            </View>
          ) : null}
          {product.deliveryText ? (
            <View style={styles.metaRow}>
              <FontAwesome5 name="shipping-fast" size={12} color={COLORS.onSurfaceVariant} />
              <Text style={styles.metaText}>{product.deliveryText}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Compatible Devices</Text>
          <Text style={styles.compatBody}>{product.compatibility}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Quantity</Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              style={styles.stepperBtn}
            >
              <Text style={styles.stepperGlyph}>−</Text>
            </Pressable>
            <Text style={styles.stepperVal}>{quantity}</Text>
            <Pressable
              onPress={() =>
                setQuantity((q) =>
                  inStock ? Math.min(product.stockQty, q + 1) : q + 1
                )
              }
              style={styles.stepperBtn}
            >
              <Text style={styles.stepperGlyph}>+</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={() => onAddToCart(product, quantity)}
          disabled={!inStock}
          style={[styles.addBtn, !inStock && styles.addBtnDisabled]}
        >
          <Text style={styles.addBtnText}>
            {inStock ? `Add to Cart · ${formatINR(price * quantity)}` : "Out of Stock"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  wishBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  wishGlyph: { fontSize: 18, color: COLORS.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  imagePlaceholder: {
    height: 220,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  imageBadgeRow: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skuBadge: {
    backgroundColor: COLORS.primaryContainer,
    color: COLORS.onPrimaryContainer,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gradeBadge: {
    backgroundColor: COLORS.surfaceContainerHigh,
    color: COLORS.onSurface,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  brandText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  title: { fontSize: 18, fontWeight: "800", color: COLORS.onSurface },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  priceGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  price: { fontSize: 22, fontWeight: "800", color: COLORS.onSurface },
  mrpText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textDecorationLine: "line-through",
  },
  discountText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.success,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 2,
  },
  offerText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    flex: 1,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    flex: 1,
  },
  stockPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  stockIn: { backgroundColor: COLORS.successContainer },
  stockOut: { backgroundColor: COLORS.errorContainer },
  stockText: { fontSize: 11, fontWeight: "700" },
  stockTextIn: { color: COLORS.onSuccessContainer },
  stockTextOut: { color: COLORS.onErrorContainer },
  sectionHeading: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  compatBody: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 19 },
  stepper: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  stepperBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  stepperGlyph: { fontSize: 16, fontWeight: "700", color: COLORS.primary },
  stepperVal: { paddingHorizontal: 12, fontSize: 15, fontWeight: "700" },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnDisabled: { backgroundColor: COLORS.outlineVariant },
  addBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
