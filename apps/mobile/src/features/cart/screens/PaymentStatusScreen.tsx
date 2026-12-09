import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatINR } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";

interface PaymentStatusScreenProps {
  orderNumber: string;
  amount: number;
  status: "FAILED" | "PENDING";
  onBack: () => void;
  onRetryPayment: () => void;
  onCheckOrders: () => void;
}

export function PaymentStatusScreen({
  orderNumber,
  amount,
  status,
  onBack,
  onRetryPayment,
  onCheckOrders,
}: PaymentStatusScreenProps) {
  const isFailed = status === "FAILED";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Payment Status</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.card,
            isFailed ? styles.cardFailed : styles.cardPending,
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              isFailed ? styles.iconFailed : styles.iconPending,
            ]}
          >
            <Text style={styles.iconText}>{isFailed ? "âœ•" : "â³"}</Text>
          </View>

          <Text style={styles.title}>
            {isFailed ? "UPI Payment Failed" : "Confirming Bank Transfer"}
          </Text>
          <Text style={styles.subtitle}>
            {isFailed
              ? `Your bank declined ${formatINR(amount)} for Order #${orderNumber} due to a UPI timeout. No amount was deducted.`
              : `Waiting for NEFT / UPI settlement confirmation for ${formatINR(amount)} on Order #${orderNumber}. Usually completes within 2â€“5 minutes.`}
          </Text>

          <Pressable
            onPress={isFailed ? onRetryPayment : onCheckOrders}
            style={isFailed ? styles.primaryBtn : styles.secondaryBtn}
          >
            <Text
              style={isFailed ? styles.primaryBtnText : styles.secondaryBtnText}
            >
              {isFailed ? "Retry Payment" : "Check Order Status"}
            </Text>
          </Pressable>
        </View>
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
  content: { padding: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1.5,
    alignItems: "center",
    gap: 12,
  },
  cardFailed: { borderColor: COLORS.error },
  cardPending: { borderColor: COLORS.warning },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  iconFailed: { backgroundColor: COLORS.errorContainer },
  iconPending: { backgroundColor: COLORS.warningContainer },
  iconText: { fontSize: 22, fontWeight: "800", color: COLORS.onSurface },
  title: { fontSize: 18, fontWeight: "800", color: COLORS.onSurface, textAlign: "center" },
  subtitle: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
  },
  primaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  secondaryBtnText: { color: COLORS.onSurface, fontSize: 14, fontWeight: "700" },
});
