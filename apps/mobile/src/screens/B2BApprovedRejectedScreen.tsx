import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

type ApplicationStatus = "approved" | "rejected" | "pending";

interface B2BApprovedRejectedScreenProps {
  status: ApplicationStatus;
  businessName?: string;
  gstNumber?: string;
  creditLimit?: number;
  rejectionReason?: string;
  appliedAt?: string;
  reviewedAt?: string;
  onBack: () => void;
  onReapply?: () => void;
  onViewDashboard?: () => void;
}

export function B2BApprovedRejectedScreen({
  status,
  businessName = "ABC Traders Pvt Ltd",
  gstNumber = "29ABCDE1234F1Z5",
  creditLimit = 500000,
  rejectionReason,
  appliedAt = "2024-01-15",
  reviewedAt = "2024-01-18",
  onBack,
  onReapply,
  onViewDashboard,
}: B2BApprovedRejectedScreenProps) {
  const isApproved = status === "approved";
  const isRejected = status === "rejected";
  const isPending = status === "pending";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>B2B Application Status</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Card */}
        <View
          style={[
            styles.statusCard,
            isApproved && styles.statusCardApproved,
            isRejected && styles.statusCardRejected,
            isPending && styles.statusCardPending,
          ]}
        >
          <Text style={styles.statusIcon}>
            {isApproved ? "✓" : isRejected ? "✕" : "⟳"}
          </Text>
          <Text style={styles.statusTitle}>
            {isApproved
              ? "Application Approved!"
              : isRejected
              ? "Application Rejected"
              : "Application Under Review"}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isApproved
              ? "Your B2B wholesale account is now active"
              : isRejected
              ? "We couldn't approve your application at this time"
              : "Our team is reviewing your application"}
          </Text>
        </View>

        {/* Business Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Business Details</Text>
          <View style={styles.detailCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Business Name</Text>
              <Text style={styles.detailValue}>{businessName}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>GST Number</Text>
              <Text style={styles.detailValue}>{gstNumber}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Applied On</Text>
              <Text style={styles.detailValue}>{appliedAt}</Text>
            </View>
            {reviewedAt && (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reviewed On</Text>
                  <Text style={styles.detailValue}>{reviewedAt}</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Approved Benefits */}
        {isApproved && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your B2B Benefits</Text>
            <View style={styles.benefitCard}>
              <View style={styles.benefitRow}>
                <Text style={styles.benefitIcon}>💰</Text>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitTitle}>Credit Limit</Text>
                  <Text style={styles.benefitValue}>₹{(creditLimit / 1000).toFixed(0)}K</Text>
                </View>
              </View>
            </View>

            <View style={styles.benefitCard}>
              <View style={styles.benefitRow}>
                <Text style={styles.benefitIcon}>📊</Text>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitTitle}>Wholesale Pricing</Text>
                  <Text style={styles.benefitDesc}>Access special B2B rates</Text>
                </View>
              </View>
            </View>

            <View style={styles.benefitCard}>
              <View style={styles.benefitRow}>
                <Text style={styles.benefitIcon}>📄</Text>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitTitle}>GST Invoices</Text>
                  <Text style={styles.benefitDesc}>Download tax-compliant invoices</Text>
                </View>
              </View>
            </View>

            <View style={styles.benefitCard}>
              <View style={styles.benefitRow}>
                <Text style={styles.benefitIcon}>⚡</Text>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitTitle}>Quick Order Pad</Text>
                  <Text style={styles.benefitDesc}>Bulk order via SKU entry</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Rejection Reason */}
        {isRejected && rejectionReason && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reason for Rejection</Text>
            <View style={styles.reasonCard}>
              <Text style={styles.reasonText}>{rejectionReason}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                You can reapply after addressing the issues mentioned above. Our support team
                is available to assist you.
              </Text>
            </View>
          </View>
        )}

        {/* Pending Info */}
        {isPending && (
          <View style={styles.section}>
            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                Our team typically reviews applications within 2-3 business days. You'll
                receive an email notification once the review is complete.
              </Text>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          {isApproved && (
            <Pressable onPress={onViewDashboard} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>View B2B Dashboard</Text>
            </Pressable>
          )}

          {isRejected && (
            <Pressable onPress={onReapply} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Reapply for B2B Account</Text>
            </Pressable>
          )}

          <Pressable onPress={onBack} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>
              {isApproved ? "Continue Shopping" : "Back to Home"}
            </Text>
          </Pressable>
        </View>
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
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  statusCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    gap: 8,
  },
  statusCardApproved: {
    backgroundColor: COLORS.successContainer,
  },
  statusCardRejected: {
    backgroundColor: COLORS.errorContainer,
  },
  statusCardPending: {
    backgroundColor: COLORS.warningContainer,
  },
  statusIcon: {
    fontSize: 56,
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  statusSubtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
  },
  benefitCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  benefitIcon: {
    fontSize: 28,
  },
  benefitContent: {
    flex: 1,
    gap: 2,
  },
  benefitTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  benefitValue: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.primary,
  },
  benefitDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  reasonCard: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  reasonText: {
    fontSize: 13,
    color: COLORS.onErrorContainer,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 20,
  },
  actions: {
    gap: 12,
    paddingTop: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
