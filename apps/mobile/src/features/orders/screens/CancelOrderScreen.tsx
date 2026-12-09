import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { formatINR } from "../../home/services/home";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

interface CancelOrderScreenProps {
  orderNumber: string;
  itemCount: number;
  totalAmount: number;
  paymentMethod?: string;
  accessToken?: string;
  onBack: () => void;
  onConfirmCancel: (reason: string) => void;
}

const CANCEL_REASONS = [
  "Ordered wrong mobile model part",
  "Need faster delivery / urgent repair",
  "Customer cancelled repair job",
];

function formatPaymentChannel(method?: string): string {
  if (!method) return "Paid via UPI";
  if (method.includes("CARD")) return "Paid via Card";
  if (method.includes("NETBANKING")) return "Paid via NetBanking";
  return "Paid via UPI";
}

export function CancelOrderScreen({
  orderNumber,
  itemCount,
  totalAmount,
  paymentMethod,
  accessToken,
  onBack,
  onConfirmCancel,
}: CancelOrderScreenProps) {
  const insets = useSafeAreaInsets();
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleConfirm = async () => {
    setErrorMessage(null);
    const apiBase = getApiBaseUrl();
    if (!apiBase || !accessToken) {
      onConfirmCancel(selectedReason);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `${apiBase}/api/orders/${encodeURIComponent(orderNumber)}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ reason: selectedReason }),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to cancel this order.");
        return;
      }
      onConfirmCancel(selectedReason);
    } catch {
      setErrorMessage("Network error cancelling order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Back to Orders"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Cancel Order #{orderNumber}
          </Text>
          <Text style={styles.headerSub}>
            {itemCount} {itemCount === 1 ? "item" : "items"} â€¢{" "}
            {formatINR(totalAmount)} â€¢ {formatPaymentChannel(paymentMethod)}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Reason Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Select Cancellation Reason</Text>
          <View style={styles.reasonList}>
            {CANCEL_REASONS.map((r) => {
              const active = selectedReason === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setSelectedReason(r)}
                  style={[styles.reasonItem, active && styles.reasonItemActive]}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      active && styles.radioOuterActive,
                    ]}
                  >
                    {active ? <View style={styles.radioInner} /> : null}
                  </View>
                  <Text
                    style={[
                      styles.reasonText,
                      active && styles.reasonTextActive,
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Refund Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Instant Refund Details</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.metaLabel}>Refund Amount</Text>
            <Text style={styles.refundAmount}>{formatINR(totalAmount)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.metaLabel}>Destination</Text>
            <Text style={styles.metaValue}>Original UPI (2â€“4 hrs)</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Confirm */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable onPress={onBack} disabled={submitting} style={styles.keepBtn}>
          <Text style={styles.keepBtnText}>Keep Order</Text>
        </Pressable>
        <Pressable
          onPress={handleConfirm}
          disabled={submitting}
          style={[styles.cancelBtn, submitting && styles.cancelBtnDisabled]}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.cancelBtnText}>Confirm Cancellation</Text>
          )}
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
    gap: 8,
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
  headerTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  headerSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 8,
    padding: 12,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  reasonList: { gap: 8 },
  reasonItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  reasonItemActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  reasonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  reasonTextActive: { color: COLORS.onPrimaryContainer },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: { fontSize: 14, color: COLORS.onSurfaceVariant },
  metaValue: { fontSize: 14, fontWeight: "500", color: COLORS.onSurface },
  refundAmount: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.success,
    fontVariant: ["tabular-nums"],
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  keepBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  keepBtnText: { fontSize: 14, fontWeight: "600", color: COLORS.onSurface },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnDisabled: { opacity: 0.7 },
  cancelBtnText: { fontSize: 14, fontWeight: "600", color: COLORS.onPrimary },
});
