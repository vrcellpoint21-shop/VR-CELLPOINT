import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { B2BApplicationSummary } from "../lib/b2b";
import { COLORS } from "../theme/colors";

interface B2BApplicationStatusScreenProps {
  application: B2BApplicationSummary;
  onBrowseRetail: () => void;
  onUpdateDocuments: () => void;
  onOpenQuickOrder?: () => void;
}

export function B2BApplicationStatusScreen({
  application,
  onBrowseRetail,
  onUpdateDocuments,
  onOpenQuickOrder,
}: B2BApplicationStatusScreenProps) {
  const isApproved = application.status === "APPROVED";
  const isRejected = application.status === "REJECTED";

  const statusBadgeLabel = isApproved
    ? "Approved Wholesale"
    : isRejected
    ? "Application Rejected"
    : application.status === "ADDITIONAL_DOCUMENTS_REQUIRED"
    ? "Additional Documents Required"
    : "Pending Admin Review";

  const heroTitle = isApproved
    ? "Wholesale Account Activated"
    : isRejected
    ? "Application Not Approved"
    : "Application Under Review";

  const heroDescription = isApproved
    ? "Your business is verified. Wholesale prices and bulk tiers are now unlocked."
    : isRejected
    ? application.reviewNotes ??
      "Your B2B application was rejected. You may still shop at retail prices or update documents."
    : "Wholesale pricing unlocks once our team verifies your GST & PAN documents.";

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.mainStack}>
          {/* Status Hero */}
          <View style={styles.heroCard}>
            <View
              style={[
                styles.heroIconCircle,
                isApproved
                  ? styles.heroIconApproved
                  : isRejected
                  ? styles.heroIconRejected
                  : styles.heroIconPending,
              ]}
            >
              <Text style={styles.heroIconText}>
                {isApproved ? "✓" : isRejected ? "✕" : "⏳"}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                isApproved
                  ? styles.badgeApproved
                  : isRejected
                  ? styles.badgeRejected
                  : styles.badgePending,
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  isApproved
                    ? styles.badgeTextApproved
                    : isRejected
                    ? styles.badgeTextRejected
                    : styles.badgeTextPending,
                ]}
              >
                {statusBadgeLabel}
              </Text>
            </View>
            <Text style={styles.heroTitle}>{heroTitle}</Text>
            <Text style={styles.heroSubtitle}>{heroDescription}</Text>
          </View>

          {/* Approval Timeline */}
          <View style={styles.timelineCard}>
            <Text style={styles.timelineHeading}>Verification Progress</Text>

            <View style={styles.timelineItem}>
              <Text style={styles.stepDoneIcon}>●</Text>
              <View style={styles.timelineTextWrap}>
                <Text style={styles.stepTitle}>Application Submitted</Text>
                <Text style={styles.stepSub}>
                  {application.businessName} · Ref #{application.referenceCode}
                </Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text
                style={
                  isApproved
                    ? styles.stepDoneIcon
                    : isRejected
                    ? styles.stepRejectedIcon
                    : styles.stepPendingIcon
                }
              >
                ●
              </Text>
              <View style={styles.timelineTextWrap}>
                <Text style={styles.stepTitle}>
                  GST &amp; Document Verification
                </Text>
                <Text style={styles.stepSub}>
                  {isApproved
                    ? "Verified by VRCELL POINT team"
                    : "Usually completed within 24 hours"}
                </Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text
                style={isApproved ? styles.stepDoneIcon : styles.stepIdleIcon}
              >
                ○
              </Text>
              <View style={styles.timelineTextWrap}>
                <Text
                  style={[
                    styles.stepTitle,
                    !isApproved && styles.stepTitleMuted,
                  ]}
                >
                  Wholesale Account Activated
                </Text>
                <Text style={styles.stepSub}>
                  Access B2B prices &amp; bulk tiers
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          {isApproved && onOpenQuickOrder ? (
            <Pressable onPress={onOpenQuickOrder} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Open Quick-Order Pad</Text>
            </Pressable>
          ) : (
            <Pressable onPress={onBrowseRetail} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Browse Retail Catalog</Text>
            </Pressable>
          )}
          <Pressable onPress={onUpdateDocuments} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>
              {isRejected ? "Re-upload GST Document" : "Update Documents"}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  mainStack: { gap: 16 },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 10,
  },
  heroIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  heroIconPending: { backgroundColor: COLORS.warningContainer },
  heroIconApproved: { backgroundColor: COLORS.successContainer },
  heroIconRejected: { backgroundColor: COLORS.errorContainer },
  heroIconText: { fontSize: 26, fontWeight: "800", color: COLORS.onSurface },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgePending: { backgroundColor: COLORS.warningContainer },
  badgeApproved: { backgroundColor: COLORS.successContainer },
  badgeRejected: { backgroundColor: COLORS.errorContainer },
  badgeText: { fontSize: 11, fontWeight: "700" },
  badgeTextPending: { color: COLORS.onWarningContainer },
  badgeTextApproved: { color: COLORS.onSuccessContainer },
  badgeTextRejected: { color: COLORS.onErrorContainer },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
  },
  timelineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  timelineHeading: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  timelineItem: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  timelineTextWrap: { flex: 1 },
  stepDoneIcon: { fontSize: 16, color: COLORS.success, marginTop: 1 },
  stepPendingIcon: { fontSize: 16, color: COLORS.warning, marginTop: 1 },
  stepRejectedIcon: { fontSize: 16, color: COLORS.error, marginTop: 1 },
  stepIdleIcon: { fontSize: 16, color: COLORS.onSurfaceVariant, marginTop: 1 },
  stepTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  stepTitleMuted: { color: COLORS.onSurfaceVariant },
  stepSub: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  footer: { gap: 10 },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
  secondaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { color: COLORS.onSurface, fontSize: 15, fontWeight: "700" },
});
