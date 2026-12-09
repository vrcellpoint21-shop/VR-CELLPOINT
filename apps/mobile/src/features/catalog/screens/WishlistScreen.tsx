import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType } from "../../auth/services/auth";
import { HomeProductCard, formatINR, getApplicablePrice } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";

interface WishlistScreenProps {
  items: HomeProductCard[];
  customerType: CustomerType;
  onBack: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: HomeProductCard) => void;
  onSelectProduct?: (product: HomeProductCard) => void;
}

export function WishlistScreen({
  items,
  customerType,
  onBack,
  onRemove,
  onMoveToCart,
  onSelectProduct,
}: WishlistScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - 32 - 12) / 2);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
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
          <View style={styles.cardsGrid}>
            {items.map((item) => {
              const price = getApplicablePrice(item, customerType);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectProduct?.(item)}
                  style={[styles.card, { width: cardWidth }]}
                >
                  <View style={styles.imageBox}>
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.productImage}
                        resizeMode="contain"
                        accessibilityLabel={item.name}
                      />
                    ) : (
                      <FontAwesome5
                        name="microchip"
                        size={28}
                        color={COLORS.onSurfaceVariant}
                      />
                    )}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        onRemove(item.id);
                      }}
                      hitSlop={8}
                      style={styles.removeBadge}
                      accessibilityLabel={`Remove ${item.name} from wishlist`}
                    >
                      <FontAwesome5
                        name="trash-alt"
                        size={12}
                        color={COLORS.error}
                      />
                    </Pressable>
                  </View>

                  <Text style={styles.brandText} numberOfLines={1}>
                    {item.brand}
                  </Text>
                  <Text style={styles.name} numberOfLines={2}>
                    {item.name}
                  </Text>

                  <View style={styles.priceRow}>
                    <Text style={styles.price}>{formatINR(price)}</Text>
                    {item.mrp && item.mrp > price ? (
                      <Text style={styles.mrp}>{formatINR(item.mrp)}</Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onMoveToCart(item);
                    }}
                    style={styles.moveBtn}
                  >
                    <Text style={styles.moveBtnText}>Move to Cart</Text>
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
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
  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 6,
  },
  imageBox: {
    width: "100%",
    height: 104,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
    position: "relative",
  },
  productImage: {
    width: "90%",
    height: "100%",
  },
  removeBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  name: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
    minHeight: 34,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  price: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  mrp: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textDecorationLine: "line-through",
  },
  moveBtn: {
    marginTop: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  moveBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
