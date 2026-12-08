import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

interface GSTInvoice {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  date: string;
  amount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  status: "paid" | "pending" | "overdue";
}

interface B2BGSTInvoicesScreenProps {
  gstNumber: string;
  businessName: string;
  onBack: () => void;
  onDownloadInvoice: (invoiceId: string) => void;
  onViewInvoice: (invoiceId: string) => void;
}

const SAMPLE_INVOICES: GSTInvoice[] = [
  {
    id: "1",
    invoiceNumber: "INV-2024-001234",
    orderNumber: "ORD-2024-005678",
    date: "2024-01-15",
    amount: 450000,
    cgst: 20250,
    sgst: 20250,
    igst: 0,
    totalAmount: 490500,
    status: "paid",
  },
  {
    id: "2",
    invoiceNumber: "INV-2024-001156",
    orderNumber: "ORD-2024-005234",
    date: "2024-01-10",
    amount: 280000,
    cgst: 12600,
    sgst: 12600,
    igst: 0,
    totalAmount: 305200,
    status: "paid",
  },
  {
    id: "3",
    invoiceNumber: "INV-2024-001089",
    orderNumber: "ORD-2024-004987",
    date: "2024-01-05",
    amount: 125000,
    cgst: 0,
    sgst: 0,
    igst: 11250,
    totalAmount: 136250,
    status: "pending",
  },
];

export function B2BGSTInvoicesScreen({
  gstNumber = "29ABCDE1234F1Z5",
  businessName = "ABC Traders Pvt Ltd",
  onBack,
  onDownloadInvoice,
  onViewInvoice,
}: B2BGSTInvoicesScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<"all" | "paid" | "pending" | "overdue">("all");

  const filteredInvoices = SAMPLE_INVOICES.filter((invoice) => {
    const matchesSearch =
      !searchQuery ||
      invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.orderNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter = selectedFilter === "all" || invoice.status === selectedFilter;

    return matchesSearch && matchesFilter;
  });

  const formatINR = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>GST Invoices</Text>
          <Text style={styles.headerSub}>{gstNumber}</Text>
        </View>
      </View>

      {/* Search & Filters */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by invoice or order number..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(["all", "paid", "pending", "overdue"] as const).map((filter) => {
            const active = selectedFilter === filter;
            return (
              <Pressable
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {filter === "all" ? "All" : filter.charAt(0).toUpperCase() + filter.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Business Info */}
        <View style={styles.businessCard}>
          <Text style={styles.businessLabel}>Invoices for</Text>
          <Text style={styles.businessName}>{businessName}</Text>
        </View>

        {/* Invoices List */}
        {filteredInvoices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={styles.emptyTitle}>No invoices found</Text>
            <Text style={styles.emptySub}>
              {searchQuery
                ? "Try adjusting your search criteria"
                : "Your GST invoices will appear here"}
            </Text>
          </View>
        ) : (
          <View style={styles.invoicesContainer}>
            {filteredInvoices.map((invoice) => (
              <View key={invoice.id} style={styles.invoiceCard}>
                <View style={styles.invoiceHeader}>
                  <View>
                    <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
                    <Text style={styles.orderNumber}>Order: {invoice.orderNumber}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      invoice.status === "paid" && styles.statusBadgePaid,
                      invoice.status === "pending" && styles.statusBadgePending,
                      invoice.status === "overdue" && styles.statusBadgeOverdue,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        invoice.status === "paid" && styles.statusTextPaid,
                        invoice.status === "pending" && styles.statusTextPending,
                        invoice.status === "overdue" && styles.statusTextOverdue,
                      ]}
                    >
                      {invoice.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.invoiceDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date</Text>
                    <Text style={styles.detailValue}>{invoice.date}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Taxable Amount</Text>
                    <Text style={styles.detailValue}>{formatINR(invoice.amount)}</Text>
                  </View>
                  {invoice.cgst > 0 && (
                    <>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>CGST (4.5%)</Text>
                        <Text style={styles.detailValue}>{formatINR(invoice.cgst)}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>SGST (4.5%)</Text>
                        <Text style={styles.detailValue}>{formatINR(invoice.sgst)}</Text>
                      </View>
                    </>
                  )}
                  {invoice.igst > 0 && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>IGST (9%)</Text>
                      <Text style={styles.detailValue}>{formatINR(invoice.igst)}</Text>
                    </View>
                  )}
                  <View style={[styles.detailRow, styles.totalRow]}>
                    <Text style={styles.totalLabel}>Total Amount</Text>
                    <Text style={styles.totalValue}>{formatINR(invoice.totalAmount)}</Text>
                  </View>
                </View>

                <View style={styles.invoiceActions}>
                  <Pressable
                    onPress={() => onViewInvoice(invoice.id)}
                    style={styles.viewButton}
                  >
                    <Text style={styles.viewButtonText}>View</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDownloadInvoice(invoice.id)}
                    style={styles.downloadButton}
                  >
                    <Text style={styles.downloadButtonText}>⬇ Download PDF</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: {
    fontSize: 20,
    color: COLORS.onSurface,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  filterSection: {
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  filterChipTextActive: {
    color: COLORS.onPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  businessCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  businessLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
    textTransform: "uppercase",
  },
  businessName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  invoicesContainer: {
    gap: 12,
  },
  invoiceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  invoiceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  invoiceNumber: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  orderNumber: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgePaid: {
    backgroundColor: COLORS.successContainer,
  },
  statusBadgePending: {
    backgroundColor: COLORS.warningContainer,
  },
  statusBadgeOverdue: {
    backgroundColor: COLORS.errorContainer,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  statusTextPaid: {
    color: COLORS.onSuccessContainer,
  },
  statusTextPending: {
    color: COLORS.onWarningContainer,
  },
  statusTextOverdue: {
    color: COLORS.onErrorContainer,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
  },
  invoiceDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 12,
    color: COLORS.onSurface,
    fontWeight: "600",
  },
  totalRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.primary,
  },
  invoiceActions: {
    flexDirection: "row",
    gap: 10,
  },
  viewButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  viewButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  downloadButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  downloadButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
