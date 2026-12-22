import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { CustomerType, canViewWholesalePrice } from "../../auth/services/auth";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { useKeyboardVisible } from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

export interface QuickOrderLine {
  productId: string;
  name?: string;
  unitPrice?: number;
  retailPrice?: number;
  moq?: number;
  quantity: number;
}

interface B2BQuickOrderScreenProps {
  customerType: CustomerType;
  businessName?: string;
  accessToken?: string;
  onBack: () => void;
  onSubmitLines: (lines: QuickOrderLine[]) => Promise<void> | void;
}

interface ProductSearchResult {
  id: string;
  name: string;
  retailPrice: number;
  wholesalePrice: number;
  moq?: number;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function B2BQuickOrderScreen({
  customerType,
  businessName,
  accessToken,
  onBack,
  onSubmitLines,
}: B2BQuickOrderScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const isApprovedB2B = canViewWholesalePrice(customerType);

  const [skuInput, setSkuInput] = useState("");
  const [qtyInput, setQtyInput] = useState("10");
  const [lines, setLines] = useState<QuickOrderLine[]>([]);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const qtyRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleAddSku = async () => {
    setError(null);
    const cleanSku = skuInput.trim().toUpperCase();
    const qty = Math.max(1, Number(qtyInput) || 1);
    if (cleanSku.length < 2) {
      setError("Enter a valid Product ID or part name.");
      return;
    }

    setLookingUp(true);
    try {
      const apiBase = getApiBaseUrl();
      let matched: ProductSearchResult | undefined;

      if (apiBase) {
        const res = await fetch(
          `${apiBase}/api/mobile/products?q=${encodeURIComponent(cleanSku)}&limit=10`,
          {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
          }
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            items?: ProductSearchResult[];
          };
          const items = payload.items ?? [];
          matched =
            items.find((p) => p.id.toUpperCase() === cleanSku) ?? items[0];
        }
      }

      if (!matched) {
        setError(`No catalog product found for "${cleanSku}".`);
        return;
      }

      const unitPrice = isApprovedB2B
        ? Number(matched.wholesalePrice || matched.retailPrice)
        : Number(matched.retailPrice);
      const retailPrice = Number(matched.retailPrice || unitPrice);
      const moq = matched.moq ?? 1;
      const finalQty = Math.max(moq, qty);
      const resolvedId = matched.id.toUpperCase();

      setLines((prev) => {
        const existingIdx = prev.findIndex((l) => l.productId === resolvedId);
        if (existingIdx >= 0) {
          return prev.map((l, i) =>
            i === existingIdx ? { ...l, quantity: l.quantity + finalQty } : l
          );
        }
        return [
          ...prev,
          {
            productId: resolvedId,
            name: matched!.name,
            unitPrice,
            retailPrice,
            moq,
            quantity: finalQty,
          },
        ];
      });
      setSkuInput("");
      setQtyInput("10");
    } catch {
      setError("Network error looking up Product ID.");
    } finally {
      setLookingUp(false);
    }
  };

  const adjustQuantity = (productId: string, delta: number) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.productId !== productId) return line;
        const minQty = line.moq ?? 1;
        return { ...line, quantity: Math.max(minQty, line.quantity + delta) };
      })
    );
  };

  const removeLine = (productId: string) => {
    setLines((prev) => prev.filter((line) => line.productId !== productId));
  };

  const totalUnits = lines.reduce((sum, l) => sum + l.quantity, 0);
  const wholesaleSubtotal = lines.reduce(
    (sum, l) => sum + (l.unitPrice ?? 0) * l.quantity,
    0
  );
  const retailSubtotal = lines.reduce(
    (sum, l) => sum + (l.retailPrice ?? l.unitPrice ?? 0) * l.quantity,
    0
  );
  const bulkSavings = Math.max(0, retailSubtotal - wholesaleSubtotal);
  const gstAmount = Math.round(wholesaleSubtotal * 0.18);
  const netPayable = wholesaleSubtotal + gstAmount;

  const handleSubmit = async () => {
    setError(null);
    if (lines.length === 0) {
      setError("Add at least one product line before adding to cart.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitLines(lines);
    } catch {
      setError("Unable to add quick-order lines to cart.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top Contextual Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={onBack}
            style={styles.backBtn}
            accessibilityLabel="Back to Home"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              B2B Quick-Order Pad
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {businessName || "Wholesale Account"} •{" "}
              {isApprovedB2B ? "Tier A" : "Retail Preview"}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.gstBadge,
            !isApprovedB2B && styles.gstBadgePending,
          ]}
        >
          <Text
            style={[
              styles.gstBadgeText,
              !isApprovedB2B && styles.gstBadgeTextPending,
            ]}
          >
            {isApprovedB2B ? "✓ GST Active" : "Pending B2B"}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {!isApprovedB2B ? (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>Wholesale Access Pending</Text>
              <Text style={styles.warningText}>
                Quick-order bulk items will use Retail pricing until your B2B
                account is approved by an admin.
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Fast Product ID Entry Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Fast Product ID Entry</Text>
              <Text style={styles.scanLabel}>Catalog Lookup</Text>
            </View>

            <View style={styles.entryRow}>
              <View style={styles.skuFieldWrap}>
                <Text style={styles.fieldLabel}>Product ID / Part Name</Text>
                <TextInput
                  value={skuInput}
                  onChangeText={(t) => setSkuInput(t.toUpperCase())}
                  placeholder="e.g. VR-SAM-DSP-00001"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  autoCapitalize="characters"
                  returnKeyType="next"
                  onSubmitEditing={() => qtyRef.current?.focus()}
                  style={[styles.input, styles.monoText]}
                />
              </View>
              <View style={styles.qtyFieldWrap}>
                <Text style={styles.fieldLabel}>Qty</Text>
                <TextInput
                  ref={qtyRef}
                  value={qtyInput}
                  onChangeText={(t) => setQtyInput(t.replace(/\D/g, ""))}
                  placeholder="10"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={handleAddSku}
                  style={[styles.input, styles.qtyInput]}
                />
              </View>
              <Pressable
                onPress={handleAddSku}
                disabled={lookingUp}
                style={styles.addBtn}
                accessibilityLabel="Add Product line"
              >
                {lookingUp ? (
                  <ActivityIndicator size="small" color={COLORS.onPrimary} />
                ) : (
                  <Text style={styles.addBtnText}>+</Text>
                )}
              </Pressable>
            </View>
          </View>

          {/* Active Order Lines */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.cardTitle}>
                Order Lines ({lines.length} Item{lines.length === 1 ? "" : "s"})
              </Text>
              <Text style={styles.totalUnitsLabel}>
                {totalUnits} total units
              </Text>
            </View>

            {lines.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No products added yet</Text>
                <Text style={styles.emptySub}>
                  Enter a Product ID or part name above and tap + to add it to your
                  quick-order pad.
                </Text>
              </View>
            ) : (
              lines.map((line) => {
                const lineTotal = (line.unitPrice ?? 0) * line.quantity;
                return (
                  <View key={line.productId} style={styles.lineCard}>
                    <View style={styles.lineTop}>
                      <View style={styles.lineMeta}>
                        <Text style={[styles.lineSku, styles.monoText]}>
                          {line.productId}
                        </Text>
                        <Text style={styles.lineName} numberOfLines={1}>
                          {line.name ?? line.productId}
                        </Text>
                        <Text style={styles.lineSub}>
                          {isApprovedB2B ? "Wholesale" : "Retail"}:{" "}
                          {formatInr(line.unitPrice ?? 0)} / pc • MOQ{" "}
                          {line.moq ?? 1}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => removeLine(line.productId)}
                        style={styles.removeBtn}
                        accessibilityLabel="Remove line"
                      >
                        <Text style={styles.removeBtnText}>✕</Text>
                      </Pressable>
                    </View>

                    <View style={styles.lineBottom}>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => adjustQuantity(line.productId, -1)}
                          style={styles.stepBtn}
                          accessibilityLabel="Decrease quantity"
                        >
                          <Text style={styles.stepGlyph}>−</Text>
                        </Pressable>
                        <Text style={styles.stepValue}>{line.quantity}</Text>
                        <Pressable
                          onPress={() => adjustQuantity(line.productId, 1)}
                          style={styles.stepBtn}
                          accessibilityLabel="Increase quantity"
                        >
                          <Text style={styles.stepGlyph}>+</Text>
                        </Pressable>
                      </View>
                      <Text style={styles.lineTotal}>
                        {formatInr(lineTotal)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Wholesale Bill Summary */}
          {lines.length > 0 ? (
            <View style={styles.card}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Wholesale Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {formatInr(wholesaleSubtotal)}
                </Text>
              </View>
              {bulkSavings > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.savingsLabel}>Tier A Bulk Savings</Text>
                  <Text style={styles.savingsValue}>
                    -{formatInr(bulkSavings)}
                  </Text>
                </View>
              ) : null}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>GST (18% Input Credit)</Text>
                <Text style={styles.summaryValue}>{formatInr(gstAmount)}</Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotalRow]}>
                <Text style={styles.summaryTotalLabel}>Net Payable</Text>
                <Text style={styles.summaryTotalValue}>
                  {formatInr(netPayable)}
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {!keyboardVisible ? (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
            ]}
          >
            <Pressable
              onPress={handleSubmit}
              disabled={submitting || lines.length === 0}
              style={[
                styles.submitBtn,
                lines.length === 0 && styles.submitBtnDisabled,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>
                  Add {totalUnits} Item{totalUnits === 1 ? "" : "s"} to Cart
                </Text>
              )}
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTextWrap: { flex: 1 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  gstBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  gstBadgePending: { backgroundColor: COLORS.warningContainer },
  gstBadgeText: { fontSize: 11, fontWeight: "700", color: COLORS.success },
  gstBadgeTextPending: { color: COLORS.warning },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  warningCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  warningText: {
    fontSize: 12,
    color: COLORS.onWarningContainer,
    lineHeight: 17,
  },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  scanLabel: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  entryRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  skuFieldWrap: { flex: 1, gap: 4 },
  qtyFieldWrap: { width: 68, gap: 4 },
  fieldLabel: { fontSize: 11, fontWeight: "600", color: COLORS.onSurfaceVariant },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 10,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  monoText: { fontVariant: ["tabular-nums"], fontWeight: "600" },
  qtyInput: { textAlign: "center", fontWeight: "700" },
  addBtn: {
    width: 44,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { fontSize: 22, fontWeight: "700", color: COLORS.onPrimary },
  section: { gap: 10 },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalUnitsLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 4,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },
  lineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  lineTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  lineMeta: { flex: 1, gap: 2 },
  lineSku: { fontSize: 11, color: COLORS.onSurfaceVariant },
  lineName: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  lineSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.onSurfaceVariant },
  lineBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  stepGlyph: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  stepValue: {
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 13, color: COLORS.onSurfaceVariant },
  summaryValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  savingsLabel: { fontSize: 13, color: COLORS.success, fontWeight: "600" },
  savingsValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.success,
    fontVariant: ["tabular-nums"],
  },
  summaryTotalRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  summaryTotalLabel: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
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
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
