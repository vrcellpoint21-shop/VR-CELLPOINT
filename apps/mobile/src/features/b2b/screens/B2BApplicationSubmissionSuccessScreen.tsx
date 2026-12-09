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

interface B2BApplicationSubmissionSuccessScreenProps {
  applicationId: string;
  submittedDate: Date;
  estimatedVerificationDays: number;
  onBackToHome: () => void;
  onViewApplication: () => void;
  onContactSupport: () => void;
}

export function B2BApplicationSubmissionSuccessScreen({
  applicationId,
  submittedDate,
  estimatedVerificationDays,
  onBackToHome,
  onViewApplication,
  onContactSupport,
}: B2BApplicationSubmissionSuccessScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left", "right"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>âœ“</Text>
          </View>
          <Text style={styles.successTitle}>Application Submitted!</Text>
          <Text style={styles.successMessage}>
            Your B2B application has been successfully submitted and is under review.
          </Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Application Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Application ID</Text>
            <Text style={styles.detailValue}>{applicationId}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Submitted On</Text>
            <Text style={styles.detailValue}>
              {submittedDate.toLocaleDateString()}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Under Review</Text>
            </View>
          </View>
        </View>

        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>What Happens Next?</Text>
          
          <View style={styles.timeline}>
            <View style={styles.timelineItem}>
              <View style={styles.timelineIcon}>
                <Text style={styles.timelineIconText}>âœ“</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineStep}>Application Received</Text>
                <Text style={styles.timelineDesc}>We've received your application</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={[styles.timelineIcon, styles.timelineIconPending]}>
                <Text style={styles.timelineIconText}>2</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineStep}>Document Verification</Text>
                <Text style={styles.timelineDesc}>
                  We'll verify your documents (1-2 business days)
                </Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={[styles.timelineIcon, styles.timelineIconPending]}>
                <Text style={styles.timelineIconText}>3</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineStep}>Business Verification</Text>
                <Text style={styles.timelineDesc}>
                  Verification with government databases
                </Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={[styles.timelineIcon, styles.timelineIconPending]}>
                <Text style={styles.timelineIconText}>4</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineStep}>Account Activation</Text>
                <Text style={styles.timelineDesc}>
                  Your B2B account will be activated
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.estimatedTimeCard}>
            <Text style={styles.estimatedTimeText}>
              â±ï¸ Estimated verification time: {estimatedVerificationDays} business days
            </Text>
          </View>
        </View>

        <View style={styles.notificationCard}>
          <Text style={styles.notificationIcon}>ðŸ””</Text>
          <View style={styles.notificationContent}>
            <Text style={styles.notificationTitle}>Stay Updated</Text>
            <Text style={styles.notificationText}>
              We'll send you email and app notifications about your application status.
              You can track progress anytime from your profile.
            </Text>
          </View>
        </View>

        <View style={styles.actionsGrid}>
          <Pressable onPress={onViewApplication} style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>ðŸ“„</Text>
            </View>
            <Text style={styles.actionTitle}>View Application</Text>
            <Text style={styles.actionDesc}>Check status</Text>
          </Pressable>

          <Pressable onPress={onContactSupport} style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>ðŸ’¬</Text>
            </View>
            <Text style={styles.actionTitle}>Contact Support</Text>
            <Text style={styles.actionDesc}>Get help</Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Need More Information?</Text>
          <Text style={styles.infoText}>
            If we need any additional information or documents, we'll reach out to you
            via email or phone. Please keep your contact details updated.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={onBackToHome} style={styles.homeBtn}>
          <Text style={styles.homeBtnText}>Back to Home</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  successCard: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.success,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successIconText: {
    fontSize: 48,
    color: COLORS.onPrimary,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.success,
    textAlign: "center",
  },
  successMessage: {
    fontSize: 14,
    color: COLORS.onSuccessContainer,
    textAlign: "center",
    lineHeight: 20,
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  detailsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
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
  statusBadge: {
    backgroundColor: COLORS.warningContainer,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.warning,
  },
  timelineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  timeline: {
    gap: 20,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 12,
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineIconPending: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  timelineIconText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  timelineContent: {
    flex: 1,
    gap: 4,
  },
  timelineStep: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  timelineDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 16,
  },
  estimatedTimeCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 10,
    padding: 12,
  },
  estimatedTimeText: {
    fontSize: 13,
    color: COLORS.onInfoContainer,
    fontWeight: "600",
    textAlign: "center",
  },
  notificationCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    padding: 16,
  },
  notificationIcon: {
    fontSize: 24,
  },
  notificationContent: {
    flex: 1,
    gap: 6,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  notificationText: {
    fontSize: 12,
    color: COLORS.onPrimaryContainer,
    lineHeight: 16,
  },
  actionsGrid: {
    flexDirection: "row",
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  actionIconText: {
    fontSize: 24,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  actionDesc: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  infoCard: {
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 16,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  homeBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  homeBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
