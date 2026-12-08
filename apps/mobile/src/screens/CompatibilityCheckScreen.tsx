import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomerType } from "../lib/auth";
import { formatINR } from "../lib/home";
import { getBottomBarPadding } from "../lib/safe-area";
import { getApiBaseUrl } from "../lib/api";
import { COLORS } from "../theme/colors";

// ─── Types ───────────────────────────────────────────────────────────────────

interface CompatiblePart {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  retailPrice: number;
  wholesalePrice?: number;
  mrp?: number;
  stockQty: number;
  warrantyMonths: number;
  grade: string;
}

interface DeviceMatch {
  id: string;
  name: string;
  modelCode: string | null;
  brand: string;
  label: string;
  verifiedPartsCount: number;
}

interface CompatibilityResult {
  matched: boolean;
  query: string;
  message?: string;
  device: DeviceMatch | null;
  parts: CompatiblePart[];
}

interface CompatibilityCheckScreenProps {
  customerType: CustomerType;
  accessToken?: string;
  onBack: () => void;
  onViewProduct: (productId: string, sku: string, name: string) => void;
}

// ─── Warranty badge ───────────────────────────────────────────────────────────

function WarrantyBadge({ months }: { months: number }) {
  return (
    <View style={badgeStyles.warranty}>
      <Text style={badgeStyles.warrantyText}>{months} Months Warranty</Text>
    </View>
  );
}

function GradeBadge({ grade }: { grade: string }) {
  return (
    <View style={badgeStyles.grade}>
      <Text style={badgeStyles.gradeText}>{grade}</Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  warranty: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  warrantyText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  grade: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  gradeText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export function CompatibilityCheckScreen({
  customerType,
  accessToken,
  onBack,
  onViewProduct,
}: CompatibilityCheckScreenProps) {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const apiBase = getApiBaseUrl();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CompatibilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isB2B = customerType === "APPROVED_B2B";

  const getPrice = (part: CompatiblePart) =>
    isB2B && typeof part.wholesalePrice === "number"
      ? part.wholesalePrice
      : part.retailPrice;

  const handleVerify = async () => {
    setError(null);
    setResult(null);

    const q = query.trim();
    if (q.length < 2) {
      setError("Enter at least 2 characters.");
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      if (apiBase) {
        const headers: Record<string, string> = {};
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

        const res = await fetch(
          `${apiBase}/api/mobile/compatibility?q=${encodeURIComponent(q)}`,
          { headers }
        );
        const json = (await res.json()) as CompatibilityResult & { error?: string };

        if (!res.ok) {
          setError(json.error ?? "Unable to check compatibility.");
          return;
        }
        setResult(json);
      } else {
        // Offline placeholder
        setResult({
          matched: false,
          query: q,
          message: "No API configured. Connect to the backend to check compatibility.",
          device: null,
          parts: [],
        });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Compatibility &amp; Warranty</Text>
          <Text style={styles.headerSub}>Verify model fitment &amp; seal status</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Search card */}
        <View style={styles.searchCard}>
          <Text style={styles.searchLabel}>Check Device Fitment</Text>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Model Code or IMEI (e.g. SM-S918B, 15 Pro)"
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={handleVerify}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable
            onPress={handleVerify}
            disabled={loading}
            style={[styles.verifyBtn, loading && styles.verifyBtnDim]}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator color={COLORS.onPrimary} size="small" />
            ) : (
              <>
                <Text style={styles.verifyBtnIcon}>✓</Text>
                <Text style={styles.verifyBtnText}>Verify Compatibility</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Error */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Result: exact fit confirmed */}
        {result?.matched && result.device ? (
          <>
            <View style={styles.confirmCard}>
              <View style={styles.confirmIconRow}>
                <View style={styles.confirmIcon}>
                  <Text style={styles.confirmIconGlyph}>✓</Text>
                </View>
                <View style={styles.confirmText}>
                  <Text style={styles.confirmTitle}>Exact Fit Confirmed</Text>
                  <Text style={styles.confirmDesc}>
                    {result.device.label} matches{" "}
                    <Text style={styles.confirmBold}>
                      {result.device.verifiedPartsCount} verified spare parts
                    </Text>{" "}
                    with warranty.
                  </Text>
                </View>
              </View>
            </View>

            {/* Parts list */}
            <View style={styles.partsHeader}>
              <Text style={styles.partsTitle}>
                Verified Parts for{" "}
                {result.device.modelCode ?? result.device.name}
              </Text>
            </View>

            {result.parts.map((part) => (
              <View key={part.id} style={styles.partCard}>
                {/* Left: colour accent strip */}
                <View style={styles.partAccent} />

                <View style={styles.partBody}>
                  <View style={styles.partTop}>
                    <Text style={styles.partSku}>{part.sku}</Text>
                    <Text style={styles.partPrice}>{formatINR(getPrice(part))}</Text>
                  </View>

                  <Text style={styles.partName}>{part.name}</Text>

                  <View style={styles.badgeRow}>
                    <WarrantyBadge months={part.warrantyMonths} />
                    <GradeBadge grade={part.grade} />
                    {part.stockQty === 0 ? (
                      <View style={styles.outOfStockBadge}>
                        <Text style={styles.outOfStockText}>Out of Stock</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <Pressable
                  onPress={() => onViewProduct(part.id, part.sku, part.name)}
                  style={styles.viewBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${part.name}`}
                >
                  <Text style={styles.viewBtnText}>View</Text>
                </Pressable>
              </View>
            ))}

            {result.parts.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Device recognised, no parts listed yet</Text>
                <Text style={styles.emptySub}>
                  Parts for this model are being added. Check back soon or search by category.
                </Text>
              </View>
            ) : null}
          </>
        ) : result && !result.matched ? (
          /* No match */
          <View style={styles.noMatchCard}>
            <Text style={styles.noMatchTitle}>No Match Found</Text>
            <Text style={styles.noMatchDesc}>
              {result.message ??
                "We couldn't find a device matching that code. Try the full model name or contact support."}
            </Text>
            <Text style={styles.noMatchHint}>
              Examples: SM-S918B · iPhone 15 Pro · Redmi Note 12 Pro
            </Text>
          </View>
        ) : !result ? (
          /* Idle state */
          <View style={styles.idleCard}>
            <Text style={styles.idleTitle}>How to use</Text>
            <View style={styles.idleStep}>
              <View style={styles.idleStepNum}><Text style={styles.idleStepNumText}>1</Text></View>
              <Text style={styles.idleStepText}>
                Enter your phone's model code (found in Settings → About) or the 15-digit IMEI.
              </Text>
            </View>
            <View style={styles.idleStep}>
              <View style={styles.idleStepNum}><Text style={styles.idleStepNumText}>2</Text></View>
              <Text style={styles.idleStepText}>
                Tap Verify — we'll show every spare part that fits your exact variant.
              </Text>
            </View>
            <View style={styles.idleStep}>
              <View style={styles.idleStepNum}><Text style={styles.idleStepNumText}>3</Text></View>
              <Text style={styles.idleStepText}>
                Each part shows its warranty period and grade. Tap View to open the product.
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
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
  scrollContent: { padding: 16, gap: 14 },

  // Search card
  searchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  searchLabel: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  searchInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  verifyBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  verifyBtnDim: { opacity: 0.65 },
  verifyBtnIcon: { fontSize: 15, fontWeight: "900", color: COLORS.onPrimary },
  verifyBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },

  // Error
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", color: COLORS.onErrorContainer },

  // Confirmed
  confirmCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.success,
  },
  confirmIconRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  confirmIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmIconGlyph: { fontSize: 16, fontWeight: "900", color: "#fff" },
  confirmText: { flex: 1, gap: 4 },
  confirmTitle: { fontSize: 15, fontWeight: "800", color: COLORS.onSuccessContainer },
  confirmDesc: { fontSize: 13, color: COLORS.onSuccessContainer, lineHeight: 18 },
  confirmBold: { fontWeight: "800" },

  // Parts list header
  partsHeader: { paddingHorizontal: 2 },
  partsTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },

  // Part card
  partCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    flexDirection: "row",
    overflow: "hidden",
  },
  partAccent: { width: 4, backgroundColor: COLORS.primary },
  partBody: { flex: 1, padding: 14, gap: 6 },
  partTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  partSku: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  partPrice: { fontSize: 15, fontWeight: "800", color: COLORS.onSurface },
  partName: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  outOfStockBadge: {
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  outOfStockText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onErrorContainer,
  },
  viewBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignSelf: "stretch",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: COLORS.outlineVariant,
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },

  // No match
  noMatchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  noMatchTitle: { fontSize: 15, fontWeight: "700", color: COLORS.error },
  noMatchDesc: { fontSize: 13, color: COLORS.onSurface, lineHeight: 18 },
  noMatchHint: { fontSize: 12, color: COLORS.onSurfaceVariant, fontStyle: "italic" },

  // Empty parts
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 6,
    alignItems: "center",
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },

  // Idle how-to
  idleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  idleTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  idleStep: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  idleStepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  idleStepNumText: { fontSize: 12, fontWeight: "800", color: COLORS.onPrimaryContainer },
  idleStepText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
});
