import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { formatINR } from "../lib/home";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface CancelOrderScreenProps {
  orderNumber: string;
  itemCount: number;
  totalAmount: number;
  onBack: () => void;
  onConfirmCancel: (reason: string) => void;
}

const CANCEL_REASONS = [
  "Ordered wrong mobile model part",
  "Need faster delivery / urgent repair",
  "Customer cancelled repair job",
];

export function CancelOrderScreen({
  orderNumber,
  itemCount,
  totalAmount,
  onBack,
  onConfirmCancel,
}: CancelOrderScreenProps) {
  const insets = useSafeAreaInsets();
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Cancel Order #{orderNumber}</Text>
          <Text style={styles.headerSub}>
            {itemCount} items · {formatINR(totalAmount)} · Paid via UPI
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Select Cancellation Reason</Text>
          {CANCEL_REASONS.map((r) => {
            const active = selectedReason === r;
            return (
              <Pressable
                key={r}
                onPress={() => setSelectedReason(r)}
                style={[styles.reasonItem, active && styles.reasonItemActive]}
              >
                <Text
                  style={[
                    styles.reasonText,
                    active && styles.reasonTextActive,
                  ]}
                >
                  {active ? "● " : "○ "}
                  {r}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Instant Refund Details</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.metaLabel}>Refund Amount</Text>
            <Text style={styles.refundAmount}>{formatINR(totalAmount)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.metaLabel}>Destination</Text>
            <Text style={styles.metaValue}>Original UPI (2–4 hrs)</Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable onPress={onBack} style={styles.keepBtn}>
          <Text style={styles.keepBtnText}>Keep Order</Text>
        </Pressable>
        <Pressable
          onPress={() => onConfirmCancel(selectedReason)}
          style={styles.cancelBtn}
        >
          <Text style={styles.cancelBtnText}>Confirm Cancellation</Text>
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
  headerCopy: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  reasonItem: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  reasonItemActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  reasonText: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  reasonTextActive: { color: COLORS.onPrimaryContainer, fontWeight: "700" },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: { fontSize: 13, color: COLORS.onSurfaceVariant },
  metaValue: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  refundAmount: { fontSize: 15, fontWeight: "800", color: COLORS.success },
  bottomBar: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  keepBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  keepBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.white },
});
