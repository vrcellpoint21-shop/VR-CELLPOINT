import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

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
  businessName,
  gstNumber,
  creditLimit = 500000,
  rejectionReason,
  appliedAt,
  reviewedAt,
  onBack,
  onReapply,
  onViewDashboard,
}: B2BApprovedRejectedScreenProps) {
  const insets = useSafeAreaInsets();
  const isApproved = status === "approved";
  const isRejected = status === "rejected";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>B2B Verification Outcomes</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getBottomBarPadding(insets.bottom, 20) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {isApproved ? (
          <View style={styles.outcomeCard}>
            <View style={styles.outcomeHeader}>
              <View style={[styles.iconBox, styles.iconBoxSuccess]}>
                <Text style={[styles.iconText, styles.iconTextSuccess]}>âœ“</Text>
              </View>
              <View style={styles.outcomeHeaderBody}>
                <View style={[styles.pill, styles.pillSuccess]}>
                  <Text style={[styles.pillText, styles.pillTextSuccess]}>
                    Approved â€¢ Tier A
                  </Text>
                </View>
                <Text style={styles.outcomeTitle}>Wholesale Account Active</Text>
              </View>
            </View>
            <Text style={styles.outcomeDesc}>
              {businessName
                ? `${businessName} is verified. `
                : ""}
              Dealer pricing, bulk MOQ discounts, and Net-15 credit ledger
              options are enabled.
            </Text>
            {onViewDashboard ? (
              <Pressable onPress={onViewDashboard} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Open Quick-Order Pad</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {isRejected ? (
          <View style={styles.outcomeCard}>
            <View style={styles.outcomeHeader}>
              <View style={[styles.iconBox, styles.iconBoxError]}>
                <Text style={[styles.iconText, styles.iconTextError]}>!</Text>
              </View>
              <View style={styles.outcomeHeaderBody}>
                <View style={[styles.pill, styles.pillError]}>
                  <Text style={[styles.pillText, styles.pillTextError]}>
                    Action Required
                  </Text>
                </View>
                <Text style={styles.outcomeTitle}>
                  {rejectionReason ? "Application Rejected" : "GST Certificate Unreadable"}
                </Text>
              </View>
            </View>
            <Text style={styles.outcomeDesc}>
              {rejectionReason ??
                "Our team could not verify the uploaded GST document. Please upload a clearer PDF or photo."}
            </Text>
            {onReapply ? (
              <Pressable onPress={onReapply} style={styles.errorOutlineBtn}>
                <Text style={styles.errorOutlineBtnText}>
                  Re-upload GST Document
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {!isApproved && !isRejected ? (
          <View style={styles.outcomeCard}>
            <View style={styles.outcomeHeader}>
              <View style={[styles.iconBox, styles.iconBoxWarning]}>
                <Text style={[styles.iconText, styles.iconTextWarning]}>â³</Text>
              </View>
              <View style={styles.outcomeHeaderBody}>
                <View style={[styles.pill, styles.pillWarning]}>
                  <Text style={[styles.pillText, styles.pillTextWarning]}>
                    Pending Review
                  </Text>
                </View>
                <Text style={styles.outcomeTitle}>Verification In Progress</Text>
              </View>
            </View>
            <Text style={styles.outcomeDesc}>
              Our onboarding team is verifying your GSTIN and business documents.
            </Text>
          </View>
        ) : null}

        {businessName || gstNumber || appliedAt || reviewedAt ? (
          <View style={styles.detailCard}>
            <Text style={styles.detailHeading}>Business Summary</Text>
            {businessName ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Business Name</Text>
                <Text style={styles.detailValue}>{businessName}</Text>
              </View>
            ) : null}
            {gstNumber ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>GSTIN</Text>
                <Text style={[styles.detailValue, styles.monoText]}>
                  {gstNumber}
                </Text>
              </View>
            ) : null}
            {isApproved ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Credit Limit</Text>
                <Text style={styles.detailValue}>
                  â‚¹{creditLimit.toLocaleString("en-IN")}
                </Text>
              </View>
            ) : null}
            {appliedAt ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Applied On</Text>
                <Text style={styles.detailValue}>{appliedAt}</Text>
              </View>
            ) : null}
            {reviewedAt ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Reviewed On</Text>
                <Text style={styles.detailValue}>{reviewedAt}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Pressable onPress={onBack} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>
            {isApproved ? "Continue Shopping" : "Back"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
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
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  outcomeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  outcomeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  outcomeHeaderBody: { flex: 1, gap: 4 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxSuccess: { backgroundColor: COLORS.successContainer },
  iconBoxError: { backgroundColor: COLORS.errorContainer },
  iconBoxWarning: { backgroundColor: COLORS.warningContainer },
  iconText: { fontSize: 22, fontWeight: "700" },
  iconTextSuccess: { color: COLORS.success },
  iconTextError: { color: COLORS.error },
  iconTextWarning: { color: COLORS.warning },
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pillSuccess: { backgroundColor: COLORS.successContainer },
  pillError: { backgroundColor: COLORS.errorContainer },
  pillWarning: { backgroundColor: COLORS.warningContainer },
  pillText: { fontSize: 10, fontWeight: "700" },
  pillTextSuccess: { color: COLORS.success },
  pillTextError: { color: COLORS.error },
  pillTextWarning: { color: COLORS.warning },
  outcomeTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  outcomeDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  primaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  errorOutlineBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.errorContainer,
    borderWidth: 1,
    borderColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
  },
  errorOutlineBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.error,
  },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  detailHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  detailLabel: { fontSize: 12, color: COLORS.onSurfaceVariant },
  detailValue: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  monoText: { fontVariant: ["tabular-nums"] },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
});
