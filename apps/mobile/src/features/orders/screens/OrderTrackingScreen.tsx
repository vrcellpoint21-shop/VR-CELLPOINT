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

type OrderStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

interface TrackingEvent {
  status: string;
  timestamp: string;
  location?: string;
  description: string;
}

interface OrderTrackingScreenProps {
  orderNumber: string;
  currentStatus: OrderStatus;
  estimatedDelivery?: string;
  trackingNumber?: string;
  courierName?: string;
  trackingEvents: TrackingEvent[];
  wishlistCount?: number;
  cartCount?: number;
  onBack: () => void;
  onOpenWishlist?: () => void;
  onOpenCart?: () => void;
  onContactSupport?: () => void;
}

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "placed", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

export function OrderTrackingScreen({
  orderNumber,
  currentStatus,
  estimatedDelivery,
  trackingNumber,
  courierName,
  trackingEvents = [],
  wishlistCount = 0,
  cartCount = 0,
  onBack,
  onOpenWishlist,
  onOpenCart,
  onContactSupport,
}: OrderTrackingScreenProps) {
  const getStatusIndex = (status: OrderStatus) => {
    return STATUS_STEPS.findIndex((step) => step.key === status);
  };

  const currentStepIndex = getStatusIndex(currentStatus);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Track Order</Text>
          <Text style={styles.headerSub}>{orderNumber}</Text>
        </View>
        <View style={styles.headerActions}>
          {onOpenWishlist ? (
            <Pressable
              onPress={onOpenWishlist}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Wishlist"
            >
              <FontAwesome5 name="heart" size={17} color={COLORS.onSurface} />
              {wishlistCount > 0 ? (
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Cart"
            >
              <FontAwesome5
                name="shopping-cart"
                size={17}
                color={COLORS.onSurface}
              />
              {cartCount > 0 ? (
                <View style={styles.headerBadge}>
                  <Text style={styles.headerBadgeText}>
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusIcon}>
            <Text style={styles.statusIconText}>📦</Text>
          </View>
          <Text style={styles.statusTitle}>
            {STATUS_STEPS[currentStepIndex]?.label || "In Progress"}
          </Text>
          {currentStatus !== "delivered" && currentStatus !== "cancelled" && (
            <Text style={styles.statusSubtitle}>
              Estimated delivery: {estimatedDelivery}
            </Text>
          )}
          {currentStatus === "delivered" && (
            <View style={styles.deliveredBadge}>
              <Text style={styles.deliveredText}>✓ Delivered</Text>
            </View>
          )}
        </View>

        {/* Tracking Info */}
        {trackingNumber && currentStatus !== "placed" && currentStatus !== "confirmed" && (
          <View style={styles.trackingInfoCard}>
            <View style={styles.trackingRow}>
              <Text style={styles.trackingLabel}>Tracking Number</Text>
              <Text style={styles.trackingValue}>{trackingNumber}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.trackingRow}>
              <Text style={styles.trackingLabel}>Courier Partner</Text>
              <Text style={styles.trackingValue}>{courierName}</Text>
            </View>
          </View>
        )}

        {/* Progress Steps */}
        {currentStatus !== "cancelled" && (
          <View style={styles.progressSection}>
            <Text style={styles.sectionTitle}>Order Progress</Text>
            <View style={styles.stepsContainer}>
              {STATUS_STEPS.map((step, index) => {
                const isCompleted = index <= currentStepIndex;
                const isActive = index === currentStepIndex;
                const isLast = index === STATUS_STEPS.length - 1;

                return (
                  <View key={step.key} style={styles.stepRow}>
                    <View style={styles.stepIndicatorColumn}>
                      <View
                        style={[
                          styles.stepDot,
                          isCompleted && styles.stepDotCompleted,
                          isActive && styles.stepDotActive,
                        ]}
                      >
                        {isCompleted && (
                          <Text style={styles.stepDotIcon}>
                            {isActive ? "●" : "✓"}
                          </Text>
                        )}
                      </View>
                      {!isLast && (
                        <View
                          style={[
                            styles.stepLine,
                            isCompleted && styles.stepLineCompleted,
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isCompleted && styles.stepLabelCompleted,
                        isActive && styles.stepLabelActive,
                      ]}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Tracking History */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Tracking History</Text>
          <View style={styles.eventsContainer}>
            {trackingEvents.map((event, index) => (
              <View key={index} style={styles.eventCard}>
                <View style={styles.eventHeader}>
                  <Text style={styles.eventStatus}>{event.status}</Text>
                  <Text style={styles.eventTimestamp}>{event.timestamp}</Text>
                </View>
                {event.location && (
                  <Text style={styles.eventLocation}>📍 {event.location}</Text>
                )}
                <Text style={styles.eventDescription}>{event.description}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Help Section */}
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpText}>
            If you have any questions about your order or delivery, our support team
            is here to help.
          </Text>
          <Pressable onPress={onContactSupport} style={styles.helpButton}>
            <Text style={styles.helpButtonText}>Contact Support</Text>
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  headerBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  headerBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  statusCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  statusIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  statusIconText: {
    fontSize: 28,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onPrimaryContainer,
  },
  statusSubtitle: {
    fontSize: 13,
    color: COLORS.onPrimaryContainer,
    fontWeight: "500",
  },
  deliveredBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 4,
  },
  deliveredText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  trackingInfoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  trackingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  trackingLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  trackingValue: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
    marginVertical: 4,
  },
  progressSection: {
    gap: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  stepsContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepIndicatorColumn: {
    alignItems: "center",
    marginRight: 14,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotCompleted: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  stepDotActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepDotIcon: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: 32,
    backgroundColor: COLORS.outlineVariant,
  },
  stepLineCompleted: {
    backgroundColor: COLORS.primary,
  },
  stepLabel: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
    paddingTop: 2,
  },
  stepLabelCompleted: {
    color: COLORS.onSurface,
    fontWeight: "600",
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  historySection: {
    gap: 12,
  },
  eventsContainer: {
    gap: 10,
  },
  eventCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 6,
  },
  eventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eventStatus: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  eventTimestamp: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  eventLocation: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "600",
  },
  eventDescription: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
  },
  helpCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  helpTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  helpText: {
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 19,
  },
  helpButton: {
    backgroundColor: COLORS.info,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  helpButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
