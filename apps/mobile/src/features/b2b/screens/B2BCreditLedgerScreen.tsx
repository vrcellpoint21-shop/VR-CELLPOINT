import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { B2BApplicationSummary } from "../services/b2b";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

interface LedgerEntry {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  tone: "due" | "cleared" | "paid";
  statusLabel: string;
}

interface B2BCreditLedgerScreenProps {
  businessName?: string;
  gstNumber?: string;
  b2bSummary?: B2BApplicationSummary | null;
  accessToken?: string;
  onBack: () => void;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function B2BCreditLedgerScreen({
  businessName,
  gstNumber,
  b2bSummary,
  accessToken,
  onBack,
}: B2BCreditLedgerScreenProps) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [settling, setSettling] = useState(false);
  const [shopName, setShopName] = useState(
    b2bSummary?.businessName || businessName || "Business Account"
  );
  const [displayGst, setDisplayGst] = useState(gstNumber || "Not provided");
  const [totalCreditLine, setTotalCreditLine] = useState(0);
  const [outstandingDue, setOutstandingDue] = useState(0);
  const [availableCredit, setAvailableCredit] = useState(0);
  const [gstInputCredit, setGstInputCredit] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);

  const loadLedger = useCallback(async () => {
    const apiBase = getApiBaseUrl();
    if (!apiBase || !accessToken) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/api/b2b/ledger`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        businessName?: string;
        gstNumber?: string | null;
        totalCreditLine?: number;
        outstandingDue?: number;
        availableCredit?: number;
        gstInputCredit?: number;
        entries?: LedgerEntry[];
      };
      if (data.businessName) setShopName(data.businessName);
      if (data.gstNumber) setDisplayGst(data.gstNumber);
      setTotalCreditLine(data.totalCreditLine ?? 0);
      setOutstandingDue(data.outstandingDue ?? 0);
      setAvailableCredit(data.availableCredit ?? 0);
      setGstInputCredit(data.gstInputCredit ?? 0);
      setEntries(data.entries ?? []);
    } catch {
      // Keep current state on timeout/network failure
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const handleStatement = () => {
    Alert.alert(
      "Ledger Statement Ready",
      `GSTIN: ${displayGst}\nCredit Line: ${formatInr(totalCreditLine)}\nAvailable: ${formatInr(availableCredit)}\nOutstanding Due: ${formatInr(outstandingDue)}`
    );
  };

  const handlePayDue = async () => {
    if (outstandingDue <= 0) return;
    const apiBase = getApiBaseUrl();
    if (!apiBase || !accessToken) return;

    setSettling(true);
    try {
      const res = await fetch(`${apiBase}/api/b2b/ledger`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        await loadLedger();
        Alert.alert("Payment Recorded", "All pending ledger dues are settled.");
      }
    } finally {
      setSettling(false);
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
            accessibilityLabel="Back to Profile"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              B2B Credit &amp; Ledger
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {shopName} • Net-15
            </Text>
          </View>
        </View>
        <Pressable onPress={handleStatement} style={styles.statementBtn}>
          <Text style={styles.statementBtnText}>↓ Statement</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Credit Line Summary */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroOverline}>Available Credit Limit</Text>
            <View style={styles.tierBadge}>
              <Text style={styles.tierBadgeText}>Tier A</Text>
            </View>
          </View>
          <Text style={styles.heroBalance}>{formatInr(availableCredit)}</Text>
          <View style={styles.heroMetricsRow}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Total Credit Line</Text>
              <Text style={styles.heroMetricValue}>
                {formatInr(totalCreditLine)}
              </Text>
            </View>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Outstanding Due</Text>
              <Text style={styles.heroMetricValue}>
                {formatInr(outstandingDue)}
              </Text>
            </View>
          </View>
        </View>

        {/* GST Input Credit Card */}
        <View style={styles.gstCard}>
          <View style={styles.gstLeft}>
            <View style={styles.gstIconBox}>
              <FontAwesome5 name="file-invoice-dollar" size={18} color={COLORS.success} />
            </View>
            <View>
              <Text style={styles.gstTitle}>GST Input Tax Credit</Text>
              <Text style={[styles.gstSub, styles.monoText]}>{displayGst}</Text>
            </View>
          </View>
          <View style={styles.gstRight}>
            <Text style={styles.gstValue}>{formatInr(gstInputCredit)}</Text>
            <Text style={styles.gstQuarter}>Eligible</Text>
          </View>
        </View>

        {/* Recent Ledger Entries */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Ledger Activity</Text>
          {loading ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : entries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No B2B invoices or ledger entries yet.</Text>
            </View>
          ) : (
            entries.map((entry) => (
              <View key={entry.id} style={styles.entryCard}>
                <View style={styles.entryLeft}>
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <Text style={styles.entrySub}>{entry.subtitle}</Text>
                </View>
                <View style={styles.entryRight}>
                  <Text
                    style={[
                      styles.entryAmount,
                      entry.tone === "due" && styles.amountDue,
                      entry.tone === "cleared" && styles.amountCleared,
                    ]}
                  >
                    {entry.amount}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      entry.tone === "due"
                        ? styles.statusBadgeDue
                        : styles.statusBadgePaid,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        entry.tone === "due"
                          ? styles.statusTextDue
                          : styles.statusTextPaid,
                      ]}
                    >
                      {entry.statusLabel}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={handlePayDue}
          disabled={outstandingDue <= 0 || settling}
          style={[
            styles.payBtn,
            outstandingDue <= 0 && styles.payBtnDisabled,
          ]}
        >
          {settling ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.payBtnText}>
              {outstandingDue > 0
                ? `Pay ${formatInr(outstandingDue)} Due`
                : "All Ledger Dues Settled ✓"}
            </Text>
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
  statementBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  statementBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 28 },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroOverline: { fontSize: 12, fontWeight: "600", color: COLORS.primaryContainer },
  tierBadge: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierBadgeText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  heroBalance: {
    fontSize: 30,
    fontWeight: "800",
    color: COLORS.onPrimary,
    fontVariant: ["tabular-nums"],
  },
  heroMetricsRow: {
    flexDirection: "row",
    gap: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.25)",
  },
  heroMetric: { flex: 1, gap: 2 },
  heroMetricLabel: { fontSize: 11, color: COLORS.primaryContainer },
  heroMetricValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
    fontVariant: ["tabular-nums"],
  },
  gstCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  gstLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  gstIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.successContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  gstIcon: { fontSize: 18 },
  gstTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  gstSub: { fontSize: 11, color: COLORS.onSurfaceVariant, marginTop: 2 },
  monoText: { fontVariant: ["tabular-nums"] },
  gstRight: { alignItems: "flex-end" },
  gstValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.success,
    fontVariant: ["tabular-nums"],
  },
  gstQuarter: { fontSize: 11, color: COLORS.onSurfaceVariant },
  section: { gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
  },
  emptyText: { fontSize: 13, color: COLORS.onSurfaceVariant },
  entryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  entryLeft: { flex: 1, gap: 2 },
  entryTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  entrySub: { fontSize: 11, color: COLORS.onSurfaceVariant },
  entryRight: { alignItems: "flex-end", gap: 4 },
  entryAmount: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  amountDue: { color: COLORS.error },
  amountCleared: { color: COLORS.success },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  statusBadgeDue: { backgroundColor: COLORS.warningContainer },
  statusBadgePaid: { backgroundColor: COLORS.successContainer },
  statusBadgeText: { fontSize: 10, fontWeight: "700" },
  statusTextDue: { color: COLORS.warning },
  statusTextPaid: { color: COLORS.success },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  payBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.onPrimary },
});
