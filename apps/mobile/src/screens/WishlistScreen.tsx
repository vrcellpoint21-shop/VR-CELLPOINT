import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType } from "../lib/auth";
import { HomeProductCard, formatINR, getApplicablePrice } from "../lib/home";
import { COLORS } from "../theme/colors";

interface WishlistScreenProps {
  items: HomeProductCard[];
  customerType: CustomerType;
  onBack: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: HomeProductCard) => void;
}

export function WishlistScreen({
  items,
  customerType,
  onBack,
  onRemove,
  onMoveToCart,
}: WishlistScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Wishlist</Text>
          <Text style={styles.headerSub}>{items.length} saved items</Text>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
            <Text style={styles.emptySub}>
              Save frequently ordered displays, batteries, and spare parts here for quick reordering.
            </Text>
            <Pressable onPress={onBack} style={styles.browseBtn}>
              <Text style={styles.browseBtnText}>Browse Spare Parts</Text>
            </Pressable>
          </View>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.info}>
                  <Text style={styles.sku}>{item.sku}</Text>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.price}>
                    {formatINR(getApplicablePrice(item, customerType))}
                  </Text>
                </View>
                <Pressable onPress={() => onRemove(item.id)}>
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => onMoveToCart(item)}
                style={styles.moveBtn}
              >
                <Text style={styles.moveBtnText}>Move to Cart</Text>
              </Pressable>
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
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  info: { flex: 1, gap: 3 },
  sku: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  name: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  price: { fontSize: 15, fontWeight: "800", color: COLORS.onSurface },
  removeText: { fontSize: 12, fontWeight: "700", color: COLORS.error },
  moveBtn: {
    backgroundColor: COLORS.primaryContainer,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  moveBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
});
