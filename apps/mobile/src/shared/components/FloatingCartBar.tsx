import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatINR } from "../../features/home/services/home";
import { COLORS } from "../theme/colors";

interface FloatingCartBarProps {
  itemCount: number;
  totalAmount?: number;
  onPress: () => void;
  bottomOffset?: number;
}

export function FloatingCartBar({
  itemCount,
  totalAmount,
  onPress,
  bottomOffset = 10,
}: FloatingCartBarProps) {
  if (itemCount <= 0) return null;

  return (
    <View style={[styles.wrap, { marginBottom: bottomOffset }]}>
      <Pressable onPress={onPress} style={styles.bar} accessibilityLabel="View Cart">
        <View style={styles.left}>
          <View style={styles.iconWrap}>
            <FontAwesome5 name="shopping-cart" size={14} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.title}>
              {`${itemCount} ${itemCount === 1 ? "Item" : "Items"}`}
              {typeof totalAmount === "number" && totalAmount > 0
                ? ` ⬢ ${formatINR(totalAmount)}`
                : ""}
            </Text>
            <Text style={styles.sub}>Extra charges may apply at checkout</Text>
          </View>
        </View>
        <View style={styles.ctaPill}>
          <Text style={styles.ctaText}>View Cart ⬺</Text>
        </View>
      </Pressable>
    </View>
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
    shadowColor: "#001158",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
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
  title: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  sub: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 10.5,
  },
  ctaPill: {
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
});
