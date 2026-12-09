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

interface ReturnStatus {
  returnId: string;
  orderId: string;
  productName: string;
  productSku: string;
  status:
    | "requested"
    | "approved"
    | "pickup_scheduled"
    | "picked_up"
    | "received"
    | "inspecting"
    | "approved_refund"
    | "rejected"
    | "completed";
  requestDate: Date;
  reason: string;
  timeline: ReturnTimelineEvent[];
  pickupDetails?: {
    scheduledDate: Date;
    timeSlot: string;
    address: string;
  };
  refundAmount?: number;
  rejectionReason?: string;
}

interface ReturnTimelineEvent {
  id: string;
  status: string;
  description: string;
  timestamp: Date;
  isCompleted: boolean;
}

interface ReturnRequestStatusScreenProps {
  returnStatus: ReturnStatus;
  onBack: () => void;
  onContactSupport: () => void;
  onCancelReturn?: () => void;
  onViewOrder: () => void;
}

const formatINR = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getStatusColor = (status: ReturnStatus["status"]): string => {
  switch (status) {
    case "completed":
    case "approved_refund":
      return COLORS.success;
    case "rejected":
      return COLORS.error;
    case "inspecting":
    case "received":
      return COLORS.warning;
    default:
      return COLORS.info;
  }
};

const getStatusBg = (status: ReturnStatus["status"]): string => {
  switch (status) {
    case "completed":
    case "approved_refund":
      return COLORS.successContainer;
    case "rejected":
      return COLORS.errorContainer;
    case "inspecting":
    case "received":
      return COLORS.warningContainer;
    default:
      return COLORS.infoContainer;
  }
};

const getStatusLabel = (status: ReturnStatus["status"]): string => {
  const labels: Record<ReturnStatus["status"], string> = {
    requested: "Return Requested",
    approved: "Return Approved",
    pickup_scheduled: "Pickup Scheduled",
    picked_up: "Item Picked Up",
    received: "Received at Warehouse",
    inspecting: "Quality Inspection",
    approved_refund: "Refund Approved",
    rejected: "Return Rejected",
    completed: "Return Completed",
  };
  return labels[status];
};

export function ReturnRequestStatusScreen({
  returnStatus,
  onBack,
  onContactSupport,
  onCancelReturn,
  onViewOrder,
}: ReturnRequestStatusScreenProps) {
  const canCancel =
    returnStatus.status === "requested" ||
    returnStatus.status === "approved" ||
    returnStatus.status === "pickup_scheduled";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Return Status</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Header */}
        <View style={styles.statusCard}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusBg(returnStatus.status) },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(returnStatus.status) },
              ]}
            >
              {getStatusLabel(returnStatus.status)}
            </Text>
          </View>
          <Text style={styles.returnId}>Return ID: {returnStatus.returnId}</Text>
          <Text style={styles.requestDate}>
            Requested on {returnStatus.requestDate.toLocaleDateString()}
          </Text>
        </View>

        {/* Product Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Product Details</Text>
          <View style={styles.productRow}>
            <View style={styles.productPlaceholder}>
              <Text style={styles.productIcon}>ðŸ“¦</Text>
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{returnStatus.productName}</Text>
              <Text style={styles.productSku}>SKU: {returnStatus.productSku}</Text>
              <Pressable onPress={onViewOrder}>
                <Text style={styles.viewOrderLink}>View Order â†’</Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Return Reason</Text>
            <Text style={styles.reasonText}>{returnStatus.reason}</Text>
          </View>
        </View>

        {/* Pickup Details */}
        {returnStatus.pickupDetails && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pickup Details</Text>
            <View style={styles.pickupInfo}>
              <View style={styles.pickupRow}>
                <Text style={styles.pickupIcon}>ðŸ“…</Text>
                <View style={styles.pickupDetail}>
                  <Text style={styles.pickupLabel}>Scheduled Date</Text>
                  <Text style={styles.pickupValue}>
                    {returnStatus.pickupDetails.scheduledDate.toLocaleDateString()}
                  </Text>
                </View>
              </View>
              <View style={styles.pickupRow}>
                <Text style={styles.pickupIcon}>ðŸ•</Text>
                <View style={styles.pickupDetail}>
                  <Text style={styles.pickupLabel}>Time Slot</Text>
                  <Text style={styles.pickupValue}>
                    {returnStatus.pickupDetails.timeSlot}
                  </Text>
                </View>
              </View>
              <View style={styles.pickupRow}>
                <Text style={styles.pickupIcon}>ðŸ“</Text>
                <View style={styles.pickupDetail}>
                  <Text style={styles.pickupLabel}>Pickup Address</Text>
                  <Text style={styles.pickupValue}>
                    {returnStatus.pickupDetails.address}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Refund Details */}
        {returnStatus.refundAmount && (
          <View style={styles.refundCard}>
            <Text style={styles.refundTitle}>Refund Amount</Text>
            <Text style={styles.refundAmount}>
              {formatINR(returnStatus.refundAmount)}
            </Text>
            <Text style={styles.refundNote}>
              {returnStatus.status === "approved_refund"
                ? "Refund will be processed within 5-7 business days"
                : returnStatus.status === "completed"
                ? "Refund has been processed to your original payment method"
                : "Pending quality inspection"}
            </Text>
          </View>
        )}

        {/* Rejection Reason */}
        {returnStatus.rejectionReason && (
          <View style={styles.rejectionCard}>
            <Text style={styles.rejectionTitle}>âŒ Return Rejected</Text>
            <Text style={styles.rejectionReason}>
              {returnStatus.rejectionReason}
            </Text>
            <Pressable
              onPress={onContactSupport}
              style={styles.rejectionContactBtn}
            >
              <Text style={styles.rejectionContactText}>Contact Support</Text>
            </Pressable>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Return Timeline</Text>
          <View style={styles.timeline}>
            {returnStatus.timeline.map((event, index) => (
              <View key={event.id} style={styles.timelineItem}>
                <View style={styles.timelineDot}>
                  <View
                    style={[
                      styles.timelineDotInner,
                      event.isCompleted && styles.timelineDotCompleted,
                    ]}
                  />
                  {index < returnStatus.timeline.length - 1 && (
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

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {canCancel && onCancelReturn && (
            <Pressable onPress={onCancelReturn} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel Return</Text>
            </Pressable>
          )}
          <Pressable onPress={onContactSupport} style={styles.supportBtn}>
            <Text style={styles.supportBtnText}>Contact Support</Text>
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
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "700",
  },
  returnId: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  requestDate: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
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
  productRow: {
    flexDirection: "row",
    gap: 12,
  },
  productPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  productIcon: {
    fontSize: 28,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  productSku: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  viewOrderLink: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
    marginTop: 4,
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
  pickupInfo: {
    gap: 12,
  },
  pickupRow: {
    flexDirection: "row",
    gap: 12,
  },
  pickupIcon: {
    fontSize: 20,
  },
  pickupDetail: {
    flex: 1,
    gap: 4,
  },
  pickupLabel: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  pickupValue: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  refundCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.success,
  },
  refundTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSuccessContainer,
  },
  refundAmount: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.success,
  },
  refundNote: {
    fontSize: 12,
    color: COLORS.onSuccessContainer,
    textAlign: "center",
    lineHeight: 16,
  },
  rejectionCard: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.error,
  },
  rejectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onErrorContainer,
  },
  rejectionReason: {
    fontSize: 13,
    color: COLORS.onErrorContainer,
    lineHeight: 18,
  },
  rejectionContactBtn: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  rejectionContactText: {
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
  actionsContainer: {
    gap: 12,
  },
  cancelBtn: {
    backgroundColor: COLORS.errorContainer,
    borderWidth: 1,
    borderColor: COLORS.error,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.error,
  },
  supportBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  supportBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
