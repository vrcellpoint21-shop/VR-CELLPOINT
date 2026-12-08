import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { B2BApplicationSummary } from "../lib/b2b";
import { COLORS } from "../theme/colors";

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
  onBack: () => void;
}

const TOTAL_CREDIT_LINE = 500000;
const INITIAL_DUE = 181130;

const INITIAL_LEDGER: LedgerEntry[] = [
  {
    id: "led-1",
    title: "Wholesale Invoice #VP-90412",
    subtitle: "02 Dec 2026 • Due 17 Dec",
    amount: "+₹1,81,130",
    tone: "due",
    statusLabel: "Due",
  },
  {
    id: "led-2",
    title: "NEFT Settlement #PAY-8821",
    subtitle: "28 Nov 2026 • HDFC Bank",
    amount: "-₹1,24,500",
    tone: "cleared",
    statusLabel: "Cleared",
  },
  {
    id: "led-3",
    title: "Wholesale Invoice #VP-90374",
    subtitle: "19 Nov 2026 • 12 items",
    amount: "₹1,24,500",
    tone: "paid",
    statusLabel: "Paid",
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function B2BCreditLedgerScreen({
  businessName,
  gstNumber,
  b2bSummary,
  onBack,
}: B2BCreditLedgerScreenProps) {
  const [outstandingDue, setOutstandingDue] = useState(INITIAL_DUE);
  const [entries, setEntries] = useState<LedgerEntry[]>(INITIAL_LEDGER);

  const availableCredit = Math.max(0, TOTAL_CREDIT_LINE - outstandingDue);
  const displayShop =
    b2bSummary?.businessName || businessName || "Apex Mobile Care";
  const displayGst = gstNumber || "27AABCU9603R1ZM";

  const handleStatement = () => {
    Alert.alert(
      "Ledger Statement Ready",
      `GSTIN ${displayGst}\nCredit Line: ${formatInr(TOTAL_CREDIT_LINE)}\nAvailable: ${formatInr(availableCredit)}\nOutstanding Due: ${formatInr(outstandingDue)}`
    );
  };

  const handlePayDue = () => {
    if (outstandingDue <= 0) return;
    const paidAmount = formatInr(outstandingDue);
    setOutstandingDue(0);
    setEntries((prev) => [
      {
        id: `led-${Date.now()}`,
        title: "UPI / NEFT Settlement #PAY-9014",
        subtitle: "Just now • Instant Credit",
        amount: `-${paidAmount}`,
        tone: "cleared",
        statusLabel: "Cleared",
      },
      ...prev.map((item) =>
        item.tone === "due"
          ? { ...item, tone: "paid" as const, statusLabel: "Paid" }
          : item
      ),
    ]);
    Alert.alert(
      "Payment Recorded",
      `${paidAmount} settled. Full ${formatInr(TOTAL_CREDIT_LINE)} credit limit restored.`
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={onBack}
            style={styles.backBtn}
            accessibilityLabel="Back to Profile"
          >
            <Text style={styles.backGlyph}>←</Text>
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>B2B Credit &amp; Ledger</Text>
            <Text style={styles.headerSub}>{displayShop} • Net-15</Text>
          </View>
        </View>
        <Pressable onPress={handleStatement} style={styles.stmtBtn}>
          <Text style={styles.stmtBtnText}>Statement</Text>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.creditCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.creditLabel}>Available Credit Limit</Text>
            <View style={styles.tierBadge}>
              <Text style={styles.tierBadgeText}>Tier A</Text>
            </View>
          </View>
          <Text style={styles.creditHero}>{formatInr(availableCredit)}</Text>
          <View style={styles.creditMetaRow}>
            <View style={styles.creditMetaCol}>
              <Text style={styles.creditMetaLabel}>Total Credit Line</Text>
              <Text style={styles.creditMetaValue}>
                {formatInr(TOTAL_CREDIT_LINE)}
              </Text>
            </View>
            <View style={styles.creditMetaCol}>
              <Text style={styles.creditMetaLabel}>Outstanding Due</Text>
              <Text style={styles.creditMetaValue}>
                {formatInr(outstandingDue)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.gstCard}>
          <View style={styles.gstLeft}>
            <View style={styles.gstIcon}>
              <Text style={styles.gstIconText}>GST</Text>
            </View>
            <View>
              <Text style={styles.gstTitle}>GST Input Tax Credit</Text>
              <Text style={styles.gstCode}>{displayGst}</Text>
            </View>
          </View>
          <View style={styles.gstRight}>
            <Text style={styles.gstAmount}>₹42,840</Text>
            <Text style={styles.gstSub}>Q4 Eligible</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Ledger Activity</Text>

        {entries.map((entry) => (
          <View key={entry.id} style={styles.ledgerCard}>
            <View style={styles.ledgerLeft}>
              <Text style={styles.ledgerTitle}>{entry.title}</Text>
              <Text style={styles.ledgerSub}>{entry.subtitle}</Text>
            </View>
            <View style={styles.ledgerRight}>
              <Text
                style={[
                  styles.ledgerAmount,
                  entry.tone === "due"
                    ? styles.amountDue
                    : entry.tone === "cleared"
                      ? styles.amountCleared
                      : styles.amountPaid,
                ]}
              >
                {entry.amount}
              </Text>
              <View
                style={[
                  styles.statusPill,
                  entry.tone === "due" ? styles.pillWarn : styles.pillOk,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    entry.tone === "due"
                      ? styles.pillWarnText
                      : styles.pillOkText,
                  ]}
                >
                  {entry.statusLabel}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handlePayDue}
          disabled={outstandingDue <= 0}
          style={[
            styles.payBtn,
            outstandingDue <= 0 ? styles.payBtnDisabled : null,
          ]}
        >
          <Text style={styles.payBtnText}>
            {outstandingDue > 0
              ? `Pay ${formatInr(outstandingDue)} Due`
              : "All Dues Cleared"}
          </Text>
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
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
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
  stmtBtn: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  stmtBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  creditCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  creditLabel: { fontSize: 13, fontWeight: "600", color: "#DEE1FF" },
  tierBadge: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tierBadgeText: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  creditHero: { fontSize: 30, fontWeight: "800", color: COLORS.onPrimary },
  creditMetaRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "rgba(222, 225, 255, 0.3)",
    paddingTop: 10,
    gap: 16,
  },
  creditMetaCol: { flex: 1 },
  creditMetaLabel: { fontSize: 12, color: "#DEE1FF" },
  creditMetaValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
    marginTop: 2,
  },
  gstCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gstLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  gstIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#E6F4EA",
    alignItems: "center",
    justifyContent: "center",
  },
  gstIconText: { fontSize: 11, fontWeight: "800", color: "#0D5023" },
  gstTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  gstCode: { fontSize: 11, color: COLORS.onSurfaceVariant, marginTop: 2 },
  gstRight: { alignItems: "flex-end" },
  gstAmount: { fontSize: 15, fontWeight: "700", color: "#137333" },
  gstSub: { fontSize: 11, color: COLORS.onSurfaceVariant },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginTop: 4,
  },
  ledgerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  ledgerLeft: { flex: 1, gap: 2 },
  ledgerTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  ledgerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  ledgerRight: { alignItems: "flex-end", gap: 4 },
  ledgerAmount: { fontSize: 13, fontWeight: "700" },
  amountDue: { color: "#BA1A1A" },
  amountCleared: { color: "#137333" },
  amountPaid: { color: COLORS.onSurface },
  statusPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  pillWarn: { backgroundColor: "#FEF3C7" },
  pillWarnText: { color: "#6B3E00" },
  pillOk: { backgroundColor: "#E6F4EA" },
  pillOkText: { color: "#0D5023" },
  statusText: { fontSize: 11, fontWeight: "700" },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    padding: 16,
  },
  payBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  payBtnDisabled: { backgroundColor: "#137333" },
  payBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },
});
