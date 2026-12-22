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
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

export interface QuoteItem {
  id: string;
  productId: string;
  name?: string;
  unitPrice?: number;
  retailPrice?: number;
  quantity: number;
}

interface B2BBulkQuoteRequestScreenProps {
  businessName: string;
  gstNumber?: string;
  accessToken?: string;
  onBack: () => void;
  onSubmitQuote: (items: QuoteItem[], notes: string, quoteId?: string) => void;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function B2BBulkQuoteRequestScreen({
  businessName,
  gstNumber,
  accessToken,
  onBack,
  onSubmitQuote,
}: B2BBulkQuoteRequestScreenProps) {
  const insets = useSafeAreaInsets();
  const [skuInput, setSkuInput] = useState("");
  const [qtyInput, setQtyInput] = useState("50");
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const qtyRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleAddItem = async () => {
    setError(null);
    const cleanSku = skuInput.trim().toUpperCase();
    const qty = Math.max(1, Number(qtyInput) || 1);
    if (cleanSku.length < 2) {
      setError("Enter a valid Product ID.");
      return;
    }

    setLookingUp(true);
    try {
      const apiBase = getApiBaseUrl();
      let matchedName = cleanSku;
      let unitPrice = 0;
      let retailPrice = 0;

      if (apiBase) {
        const res = await fetch(
          `${apiBase}/api/mobile/products?q=${encodeURIComponent(cleanSku)}&limit=5`,
          {
            headers: accessToken
              ? { Authorization: `Bearer ${accessToken}` }
              : undefined,
          }
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            items?: Array<{
              id: string;
              name: string;
              wholesalePrice: number;
              retailPrice: number;
            }>;
          };
          const found =
            payload.items?.find((p) => p.id.toUpperCase() === cleanSku) ??
            payload.items?.[0];
          if (found) {
            matchedName = found.name;
            unitPrice = Number(found.wholesalePrice || found.retailPrice || 0);
            retailPrice = Number(found.retailPrice || unitPrice);
          }
        }
      }

      setItems((prev) => [
        ...prev,
        {
          id: `${cleanSku}-${Date.now()}`,
          productId: cleanSku,
          name: matchedName,
          unitPrice,
          retailPrice,
          quantity: qty,
        },
      ]);
      setSkuInput("");
      setQtyInput("50");
    } catch {
      setError("Unable to look up Product ID right now.");
    } finally {
      setLookingUp(false);
    }
  };

  const removeRow = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const estimatedTotal = items.reduce(
    (sum, item) => sum + (item.unitPrice ?? 0) * item.quantity,
    0
  );

  const handleSubmit = async () => {
    setError(null);
    if (items.length === 0) {
      setError("Please add at least one product item with quantity.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = getApiBaseUrl();
      let quoteId: string | undefined;

      if (apiBase && accessToken) {
        const res = await fetch(`${apiBase}/api/b2b/quotes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            items: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
            notes: additionalNotes.trim() || undefined,
          }),
        });
        const payload = (await res.json().catch(() => null)) as {
          quoteId?: string;
          error?: string;
        } | null;
        if (!res.ok) {
          setError(payload?.error ?? "Unable to submit bulk quote request.");
          return;
        }
        quoteId = payload?.quoteId;
      }

      onSubmitQuote(items, additionalNotes.trim(), quoteId);
    } catch {
      setError("Network error submitting bulk quote request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getBottomBarPadding(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={onBack}
              style={styles.backBtn}
              accessibilityLabel="Back to Quick Order"
            >
              <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
            </Pressable>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Request Bulk Quote</Text>
              <Text style={styles.headerSub}>
                Custom tier pricing for 50+ units
              </Text>
            </View>
          </View>

          {/* Verified Business Banner */}
          <View style={styles.businessBanner}>
            <View style={styles.bannerLeft}>
              <FontAwesome5 name="store" size={18} color={COLORS.onPrimaryContainer} />
              <View style={styles.bannerMeta}>
                <Text style={styles.bannerTitle} numberOfLines={1}>
                  {businessName}
                </Text>
                <Text style={[styles.bannerSub, styles.monoText]} numberOfLines={1}>
                  {gstNumber ? `GSTIN ${gstNumber}` : "B2B Wholesale Account"}
                </Text>
              </View>
            </View>
            <View style={styles.tierPill}>
              <Text style={styles.tierPillText}>Gold B2B</Text>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Quote Items Form */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Quote Line Items</Text>

            <View style={styles.addRow}>
              <TextInput
                value={skuInput}
                onChangeText={(t) => setSkuInput(t.toUpperCase())}
                placeholder="Product ID (e.g. VR-SAM-DSP-00001)"
                placeholderTextColor={COLORS.onSurfaceVariant}
                autoCapitalize="characters"
                returnKeyType="next"
                onSubmitEditing={() => qtyRef.current?.focus()}
                style={[styles.input, styles.skuInput, styles.monoText]}
              />
              <TextInput
                ref={qtyRef}
                value={qtyInput}
                onChangeText={(t) => setQtyInput(t.replace(/\D/g, ""))}
                placeholder="Qty"
                placeholderTextColor={COLORS.onSurfaceVariant}
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={handleAddItem}
                style={[styles.input, styles.qtyInput]}
              />
              <Pressable
                onPress={handleAddItem}
                disabled={lookingUp}
                style={styles.addBtn}
              >
                {lookingUp ? (
                  <ActivityIndicator size="small" color={COLORS.onPrimary} />
                ) : (
                  <Text style={styles.addBtnText}>+</Text>
                )}
              </Pressable>
            </View>

            {items.map((item) => {
              const savePct =
                item.retailPrice &&
                item.unitPrice &&
                item.retailPrice > item.unitPrice
                  ? Math.round(
                      ((item.retailPrice - item.unitPrice) / item.retailPrice) *
                        100
                    )
                  : 0;
              return (
                <View key={item.id} style={styles.itemBox}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemMeta}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {item.name ?? item.productId}
                      </Text>
                      <Text style={[styles.itemSku, styles.monoText]}>
                        {item.productId}
                      </Text>
                    </View>
                    <View style={styles.itemRight}>
                      {item.unitPrice ? (
                        <Text style={styles.itemPrice}>
                          {formatInr(item.unitPrice)}/u
                        </Text>
                      ) : null}
                      <Pressable onPress={() => removeRow(item.id)}>
                        <Text style={styles.removeLink}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                  <View style={styles.itemBottom}>
                    <Text style={styles.targetQtyText}>
                      Target Qty: {item.quantity} units
                    </Text>
                    {savePct > 0 ? (
                      <View style={styles.savePill}>
                        <Text style={styles.savePillText}>Save {savePct}%</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}

            <View style={styles.notesWrap}>
              <Text style={styles.notesLabel}>Delivery Hub &amp; Notes</Text>
              <TextInput
                value={additionalNotes}
                onChangeText={setAdditionalNotes}
                placeholder="Need dispatch to warehouse by Friday..."
                placeholderTextColor={COLORS.onSurfaceVariant}
                multiline
                numberOfLines={2}
                style={styles.notesInput}
              />
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Estimated Quote Total</Text>
              <Text style={styles.totalValue}>
                {formatInr(estimatedTotal)}
              </Text>
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={styles.submitBtn}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>
                  Send Bulk Quote Request
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  businessBanner: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  bannerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  bannerIcon: { fontSize: 20 },
  bannerMeta: { flex: 1 },
  bannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  bannerSub: {
    fontSize: 11,
    color: COLORS.onPrimaryContainer,
    marginTop: 2,
  },
  tierPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierPillText: { fontSize: 11, fontWeight: "700", color: COLORS.onPrimary },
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
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  addRow: { flexDirection: "row", gap: 8, alignItems: "center" },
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
  skuInput: { flex: 1 },
  qtyInput: { width: 64, textAlign: "center", fontWeight: "700" },
  monoText: { fontVariant: ["tabular-nums"] },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { fontSize: 20, fontWeight: "700", color: COLORS.onPrimary },
  itemBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  itemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  itemMeta: { flex: 1 },
  itemTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  itemSku: { fontSize: 11, color: COLORS.onSurfaceVariant, marginTop: 2 },
  itemRight: { alignItems: "flex-end", gap: 4 },
  itemPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  removeLink: { fontSize: 11, fontWeight: "700", color: COLORS.error },
  itemBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  targetQtyText: { fontSize: 12, color: COLORS.onSurfaceVariant },
  savePill: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  savePillText: { fontSize: 11, fontWeight: "700", color: COLORS.success },
  notesWrap: { gap: 6 },
  notesLabel: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  notesInput: {
    minHeight: 72,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.onSurface,
    textAlignVertical: "top",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  totalLabel: { fontSize: 14, color: COLORS.onSurfaceVariant },
  totalValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },
});
