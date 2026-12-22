import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { useKeyboardHeight } from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

interface ReturnRequestScreenProps {
  orderNumber: string;
  onBack: () => void;
  onSubmitReturn: (reason: string, notes: string) => void;
}

const REASONS = [
  "Incompatible Part / Wrong Model",
  "Damaged in Transit",
  "Defective Display / Battery",
  "Ordered by Mistake",
];

export function ReturnRequestScreen({
  orderNumber,
  onBack,
  onSubmitReturn,
}: ReturnRequestScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const [reason, setReason] = useState(REASONS[0]);
  const [notes, setNotes] = useState("");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Request Return</Text>
          <Text style={styles.headerSub}>Order #{orderNumber}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          keyboardHeight > 0 && { paddingBottom: keyboardHeight + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>Order #{orderNumber}</Text>
            <View style={styles.eligiblePill}>
              <Text style={styles.eligibleText}>7-Day Return Eligible</Text>
            </View>
          </View>
          <Text style={styles.summarySub}>
            Ensure original warranty seal and protective film are intact before pickup.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Select Return Reason</Text>
          {REASONS.map((r) => {
            const active = reason === r;
            return (
              <Pressable
                key={r}
                onPress={() => setReason(r)}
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

          <Text style={styles.sectionTitle}>Additional Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Describe the issue or share seal/unboxing notes..."
            multiline
            style={styles.textArea}
          />
        </View>

        <View style={styles.refundCard}>
          <Text style={styles.refundTitle}>Refund to Original UPI / Wallet</Text>
          <Text style={styles.refundSub}>
            Instant refund initiated within 24 hours after quality inspection at our hub.
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={() => onSubmitReturn(reason, notes.trim())}
          style={styles.submitBtn}
        >
          <Text style={styles.submitBtnText}>Submit Return Request</Text>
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
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 6,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  eligiblePill: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  eligibleText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  summarySub: { fontSize: 12, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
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
  textArea: {
    minHeight: 90,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    padding: 12,
    fontSize: 13,
    textAlignVertical: "top",
  },
  refundCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 4,
  },
  refundTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  refundSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
  },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
