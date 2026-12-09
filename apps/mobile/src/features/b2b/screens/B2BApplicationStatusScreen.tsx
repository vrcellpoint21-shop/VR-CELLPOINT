import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { B2BApplicationSummary } from "../services/b2b";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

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
  const insets = useSafeAreaInsets();
  const isApproved = application.status === "APPROVED";
  const isRejected = application.status === "REJECTED";

  const statusBadgeLabel = isApproved
    ? "Approved Wholesale"
    : isRejected
    ? "Application Rejected"
    : application.status === "ADDITIONAL_DOCUMENTS_REQUIRED"
    ? "Additional Documents Required"
    : "Pending Admin Review";

  const isDocsRequired =
    application.status === "ADDITIONAL_DOCUMENTS_REQUIRED";

  const heroTitle = isApproved
    ? "Wholesale Account Activated"
    : isRejected
    ? "Application Not Approved"
    : isDocsRequired
    ? "Reupload Documents Required"
    : "Application Under Review";

  const heroDescription = isApproved
    ? "Your business is verified. Wholesale prices and bulk tiers are now unlocked."
    : isRejected
    ? application.reviewNotes ??
      "Your B2B application was rejected. You may still shop at retail prices or update documents."
    : isDocsRequired
    ? application.reviewNotes ??
      "Uploaded document or shop image was not clear. Please reupload clear documents to continue B2B verification."
    : "Wholesale pricing unlocks once our team verifies your GST & PAN documents.";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: getBottomBarPadding(insets.bottom, 20) },
        ]}
        showsVerticalScrollIndicator={false}
      >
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
              <Text
                style={[
                  styles.heroIconText,
                  isApproved
                    ? styles.heroIconTextApproved
                    : isRejected
                    ? styles.heroIconTextRejected
                    : styles.heroIconTextPending,
                ]}
              >
                {isApproved ? "âœ“" : isRejected ? "âœ•" : "â³"}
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

            <View style={styles.timelineList}>
              <View style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View style={[styles.stepDot, styles.stepDotDone]} />
                  <View style={styles.railLine} />
                </View>
                <View style={styles.timelineTextWrap}>
                  <Text style={styles.stepTitle}>Application Submitted</Text>
                  <Text style={styles.stepSub}>
                    {application.businessName} Â· Ref #{application.referenceCode}
                  </Text>
                </View>
              </View>

              <View style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.stepDot,
                      isApproved
                        ? styles.stepDotDone
                        : isRejected
                        ? styles.stepDotRejected
                        : styles.stepDotPending,
                    ]}
                  />
                  <View style={styles.railLine} />
                </View>
                <View style={styles.timelineTextWrap}>
                  <Text style={styles.stepTitle}>
                    GST &amp; Document Verification
                  </Text>
                  <Text style={styles.stepSub}>
                    {isApproved
                      ? "Verified by VRShop1 team"
                      : isRejected
                      ? "Needs document correction"
                      : "Usually completed within 24 hours"}
                  </Text>
                </View>
              </View>

              <View style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.stepDot,
                      isApproved ? styles.stepDotDone : styles.stepDotIdle,
                    ]}
                  />
                </View>
                <View style={[styles.timelineTextWrap, styles.timelineTextLast]}>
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
        </View>

        <View style={styles.footer}>
          {isApproved ? (
            <>
              <Pressable onPress={onBrowseRetail} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Go to B2B Home â†’</Text>
              </Pressable>
              {onOpenQuickOrder ? (
                <Pressable onPress={onOpenQuickOrder} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Open Quick-Order Pad</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <>
              <Pressable onPress={onBrowseRetail} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Browse Retail Catalog</Text>
              </Pressable>
              <Pressable onPress={onUpdateDocuments} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>
                  {isRejected || isDocsRequired
                    ? "Re-upload Documents"
                    : "Update Documents"}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 20,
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
  heroIconText: { fontSize: 28, fontWeight: "700" },
  heroIconTextPending: { color: COLORS.warning },
  heroIconTextApproved: { color: COLORS.success },
  heroIconTextRejected: { color: COLORS.error },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgePending: { backgroundColor: COLORS.warningContainer },
  badgeApproved: { backgroundColor: COLORS.successContainer },
  badgeRejected: { backgroundColor: COLORS.errorContainer },
  badgeText: { fontSize: 12, fontWeight: "700" },
  badgeTextPending: { color: COLORS.warning },
  badgeTextApproved: { color: COLORS.success },
  badgeTextRejected: { color: COLORS.error },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },
  timelineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  timelineHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  timelineList: {
    gap: 0,
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  timelineRail: {
    width: 16,
    alignItems: "center",
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 3,
  },
  stepDotDone: { backgroundColor: COLORS.success },
  stepDotPending: { backgroundColor: COLORS.primary },
  stepDotRejected: { backgroundColor: COLORS.error },
  stepDotIdle: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.outlineVariant,
  },
  railLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.outlineVariant,
    marginVertical: 4,
  },
  timelineTextWrap: { flex: 1, paddingBottom: 16 },
  timelineTextLast: { paddingBottom: 0 },
  stepTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  stepTitleMuted: { color: COLORS.onSurfaceVariant },
  stepSub: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  footer: { gap: 10 },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: COLORS.onPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: COLORS.onSurface,
    fontSize: 13,
    fontWeight: "700",
  },
});
