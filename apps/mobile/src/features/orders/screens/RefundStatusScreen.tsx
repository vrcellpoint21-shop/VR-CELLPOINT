import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface RefundStatus {
  refundId: string;
  orderId: string;
  returnId?: string;
  amount: number;
  status:
    | "initiated"
    | "processing"
    | "approved"
    | "completed"
    | "failed"
    | "cancelled";
  initiatedDate: Date;
  completedDate?: Date;
  paymentMethod: string;
  accountDetails: string;
  reason: string;
  timeline: RefundTimelineEvent[];
  estimatedCompletionDays?: number;
  failureReason?: string;
}

interface RefundTimelineEvent {
  id: string;
  status: string;
  description: string;
  timestamp: Date;
  isCompleted: boolean;
}

interface RefundStatusScreenProps {
  refundStatus: RefundStatus;
  onBack: () => void;
  onViewOrder: () => void;
  onViewReturn?: () => void;
  onContactSupport: () => void;
}

const formatINR = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getStatusColor = (status: RefundStatus["status"]): string => {
  switch (status) {
    case "completed":
      return COLORS.success;
    case "failed":
    case "cancelled":
      return COLORS.error;
    case "processing":
    case "approved":
      return COLORS.info;
    default:
      return COLORS.warning;
  }
};

const getStatusBg = (status: RefundStatus["status"]): string => {
  switch (status) {
    case "completed":
      return COLORS.successContainer;
    case "failed":
    case "cancelled":
      return COLORS.errorContainer;
    case "processing":
    case "approved":
      return COLORS.infoContainer;
    default:
      return COLORS.warningContainer;
  }
};

const getStatusLabel = (status: RefundStatus["status"]): string => {
  const labels: Record<RefundStatus["status"], string> = {
    initiated: "Refund Initiated",
    processing: "Processing Refund",
    approved: "Refund Approved",
    completed: "Refund Completed",
    failed: "Refund Failed",
    cancelled: "Refund Cancelled",
  };
  return labels[status];
};

const getStatusIcon = (status: RefundStatus["status"]): string => {
  switch (status) {
    case "completed":
      return "âœ…";
    case "failed":
      return "âŒ";
    case "cancelled":
      return "ðŸš«";
    case "processing":
    case "approved":
      return "â³";
    default:
      return "ðŸ“";
  }
};

export function RefundStatusScreen({
  refundStatus,
  onBack,
  onViewOrder,
  onViewReturn,
  onContactSupport,
}: RefundStatusScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Refund Status</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Header */}
        <View
          style={[
            styles.statusCard,
            { backgroundColor: getStatusBg(refundStatus.status) },
          ]}
        >
          <Text style={styles.statusIcon}>
            {getStatusIcon(refundStatus.status)}
          </Text>
          <Text
            style={[
              styles.statusTitle,
              { color: getStatusColor(refundStatus.status) },
            ]}
          >
            {getStatusLabel(refundStatus.status)}
          </Text>
          <Text style={styles.refundAmount}>
            {formatINR(refundStatus.amount)}
          </Text>
          {refundStatus.status === "processing" &&
            refundStatus.estimatedCompletionDays && (
              <Text style={styles.estimatedTime}>
                Estimated completion: {refundStatus.estimatedCompletionDays} business days
              </Text>
            )}
        </View>

        {/* Refund Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Refund Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Refund ID</Text>
            <Text style={styles.detailValue}>{refundStatus.refundId}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order ID</Text>
            <Pressable onPress={onViewOrder}>
              <Text style={styles.detailLink}>{refundStatus.orderId}</Text>
            </Pressable>
          </View>

          {refundStatus.returnId && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Return ID</Text>
              <Pressable onPress={onViewReturn}>
                <Text style={styles.detailLink}>{refundStatus.returnId}</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Initiated On</Text>
            <Text style={styles.detailValue}>
              {refundStatus.initiatedDate.toLocaleDateString()}
            </Text>
          </View>

          {refundStatus.completedDate && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Completed On</Text>
              <Text style={styles.detailValue}>
                {refundStatus.completedDate.toLocaleDateString()}
              </Text>
            </View>
          )}

          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Refund Reason</Text>
            <Text style={styles.reasonText}>{refundStatus.reason}</Text>
          </View>
        </View>

        {/* Payment Method */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Refund Method</Text>

          <View style={styles.paymentMethodBox}>
            <View style={styles.paymentIcon}>
              <Text style={styles.paymentIconText}>ðŸ’³</Text>
            </View>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentMethod}>
                {refundStatus.paymentMethod}
              </Text>
              <Text style={styles.accountDetails}>
                {refundStatus.accountDetails}
              </Text>
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoIcon}>â„¹ï¸</Text>
            <Text style={styles.infoText}>
              {refundStatus.status === "completed"
                ? "Refund has been credited to your account"
                : "Refund will be processed to your original payment method"}
            </Text>
          </View>
        </View>

        {/* Failure Reason */}
        {refundStatus.failureReason && (
          <View style={styles.failureCard}>
            <Text style={styles.failureTitle}>âŒ Refund Failed</Text>
            <Text style={styles.failureReason}>
              {refundStatus.failureReason}
            </Text>
            <Pressable
              onPress={onContactSupport}
              style={styles.failureContactBtn}
            >
              <Text style={styles.failureContactText}>Contact Support</Text>
            </Pressable>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Refund Timeline</Text>
          <View style={styles.timeline}>
            {refundStatus.timeline.map((event, index) => (
              <View key={event.id} style={styles.timelineItem}>
                <View style={styles.timelineDot}>
                  <View
                    style={[
                      styles.timelineDotInner,
                      event.isCompleted && styles.timelineDotCompleted,
                    ]}
                  />
                  {index < refundStatus.timeline.length - 1 && (
                    <View
                      style={[
                        styles.timelineLine,
                        event.isCompleted && styles.timelineLineCompleted,
                      ]}
                    />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text
                    style={[
                      styles.timelineStatus,
                      event.isCompleted && styles.timelineStatusCompleted,
                    ]}
                  >
                    {event.status}
                  </Text>
                  <Text style={styles.timelineDesc}>{event.description}</Text>
                  <Text style={styles.timelineTime}>
                    {event.timestamp.toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Help Section */}
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpText}>
            If you have any questions about your refund, our support team is here
            to help.
          </Text>
          <Pressable onPress={onContactSupport} style={styles.helpBtn}>
            <Text style={styles.helpBtnText}>Contact Support</Text>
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
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  statusCard: {
    borderRadius: 16,
    padding: 24,
    gap: 8,
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  statusIcon: {
    fontSize: 56,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  refundAmount: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginTop: 4,
  },
  estimatedTime: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  detailLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: "600",
  },
  detailLink: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: "600",
  },
  reasonBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  reasonText: {
    fontSize: 13,
    color: COLORS.onSurface,
    lineHeight: 18,
  },
  paymentMethodBox: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    padding: 12,
  },
  paymentIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentIconText: {
    fontSize: 24,
  },
  paymentInfo: {
    flex: 1,
    gap: 4,
  },
  paymentMethod: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  accountDetails: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  infoBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: COLORS.infoContainer,
    borderRadius: 10,
    padding: 12,
  },
  infoIcon: {
    fontSize: 18,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 16,
  },
  failureCard: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.error,
  },
  failureTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onErrorContainer,
  },
  failureReason: {
    fontSize: 13,
    color: COLORS.onErrorContainer,
    lineHeight: 18,
  },
  failureContactBtn: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  failureContactText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
  timeline: {
    gap: 20,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 12,
  },
  timelineDot: {
    alignItems: "center",
    paddingTop: 2,
  },
  timelineDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
  },
  timelineDotCompleted: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.outlineVariant,
    marginTop: 4,
  },
  timelineLineCompleted: {
    backgroundColor: COLORS.primary,
  },
  timelineContent: {
    flex: 1,
    gap: 4,
    paddingBottom: 4,
  },
  timelineStatus: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  timelineStatusCompleted: {
    color: COLORS.onSurface,
  },
  timelineDesc: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  timelineTime: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  helpCard: {
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  helpTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  helpText: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },
  helpBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  helpBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
