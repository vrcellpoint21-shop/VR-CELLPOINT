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

interface BusinessProfile {
  businessName: string;
  businessType: string;
  gstNumber?: string;
  panNumber?: string;
  registrationDate: Date;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  creditLimit?: number;
  creditUsed?: number;
  accountStatus: "active" | "pending" | "suspended";
  verificationStatus: "verified" | "pending" | "rejected";
}

interface BusinessProfileScreenProps {
  profile: BusinessProfile;
  onBack: () => void;
  onEdit: () => void;
  onViewDocuments: () => void;
  onViewCreditDetails: () => void;
}

const formatINR = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getStatusColor = (status: string): string => {
  switch (status) {
    case "active":
    case "verified":
      return COLORS.success;
    case "pending":
      return COLORS.warning;
    case "suspended":
    case "rejected":
      return COLORS.error;
    default:
      return COLORS.onSurfaceVariant;
  }
};

const getStatusBg = (status: string): string => {
  switch (status) {
    case "active":
    case "verified":
      return COLORS.successContainer;
    case "pending":
      return COLORS.warningContainer;
    case "suspended":
    case "rejected":
      return COLORS.errorContainer;
    default:
      return COLORS.surfaceContainerHigh;
  }
};

export function BusinessProfileScreen({
  profile,
  onBack,
  onEdit,
  onViewDocuments,
  onViewCreditDetails,
}: BusinessProfileScreenProps) {
  const creditUtilization = profile.creditLimit
    ? ((profile.creditUsed || 0) / profile.creditLimit) * 100
    : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Business Profile</Text>
        <Pressable onPress={onEdit} style={styles.editBtn}>
          <Text style={styles.editIcon}>âœŽ</Text>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Business Header */}
        <View style={styles.businessHeader}>
          <View style={styles.businessIcon}>
            <Text style={styles.businessIconText}>ðŸ¢</Text>
          </View>
          <View style={styles.businessInfo}>
            <Text style={styles.businessName}>{profile.businessName}</Text>
            <Text style={styles.businessType}>{profile.businessType}</Text>
          </View>
          <View style={styles.statusBadges}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusBg(profile.accountStatus) },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(profile.accountStatus) },
                ]}
              >
                {profile.accountStatus.toUpperCase()}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusBg(profile.verificationStatus) },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(profile.verificationStatus) },
                ]}
              >
                {profile.verificationStatus === "verified" ? "âœ“ VERIFIED" : profile.verificationStatus.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Credit Limit Card */}
        {profile.creditLimit && (
          <Pressable onPress={onViewCreditDetails} style={styles.creditCard}>
            <View style={styles.creditHeader}>
              <Text style={styles.creditTitle}>Credit Limit</Text>
              <Text style={styles.creditAmount}>
                {formatINR(profile.creditLimit)}
              </Text>
            </View>
            <View style={styles.creditProgress}>
              <View
                style={[
                  styles.creditProgressBar,
                  { width: `${creditUtilization}%` },
                ]}
              />
            </View>
            <View style={styles.creditDetails}>
              <View style={styles.creditDetail}>
                <Text style={styles.creditDetailLabel}>Used</Text>
                <Text style={styles.creditDetailValue}>
                  {formatINR(profile.creditUsed || 0)}
                </Text>
              </View>
              <View style={styles.creditDetail}>
                <Text style={styles.creditDetailLabel}>Available</Text>
                <Text style={styles.creditDetailValue}>
                  {formatINR(profile.creditLimit - (profile.creditUsed || 0))}
                </Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* Business Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Business Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Business Name</Text>
            <Text style={styles.detailValue}>{profile.businessName}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Business Type</Text>
            <Text style={styles.detailValue}>{profile.businessType}</Text>
          </View>

          {profile.gstNumber && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>GST Number</Text>
              <Text style={styles.detailValue}>{profile.gstNumber}</Text>
            </View>
          )}

          {profile.panNumber && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PAN Number</Text>
              <Text style={styles.detailValue}>{profile.panNumber}</Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Registration Date</Text>
            <Text style={styles.detailValue}>
              {profile.registrationDate.toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Contact Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Contact Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Contact Person</Text>
            <Text style={styles.detailValue}>{profile.contactPerson}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email</Text>
            <Text style={styles.detailValue}>{profile.contactEmail}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone</Text>
            <Text style={styles.detailValue}>{profile.contactPhone}</Text>
          </View>
        </View>

        {/* Business Address */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Business Address</Text>
          <Text style={styles.addressText}>
            {profile.address.street}
            {"\n"}
            {profile.address.city}, {profile.address.state} {profile.address.pincode}
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsGrid}>
          <Pressable onPress={onViewDocuments} style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>ðŸ“„</Text>
            </View>
            <Text style={styles.actionTitle}>Documents</Text>
            <Text style={styles.actionDesc}>View uploaded</Text>
          </Pressable>

          <Pressable onPress={onViewCreditDetails} style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>ðŸ’³</Text>
            </View>
            <Text style={styles.actionTitle}>Credit</Text>
            <Text style={styles.actionDesc}>View details</Text>
          </Pressable>

          <Pressable onPress={onEdit} style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>âœŽ</Text>
            </View>
            <Text style={styles.actionTitle}>Edit</Text>
            <Text style={styles.actionDesc}>Update info</Text>
          </Pressable>

          <Pressable style={styles.actionCard}>
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>ðŸ“ž</Text>
            </View>
            <Text style={styles.actionTitle}>Support</Text>
            <Text style={styles.actionDesc}>Get help</Text>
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
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  editIcon: {
    fontSize: 18,
    color: COLORS.primary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  businessHeader: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  businessIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  businessIconText: {
    fontSize: 32,
  },
  businessInfo: {
    gap: 4,
  },
  businessName: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  businessType: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  statusBadges: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  creditCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  creditHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  creditTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  creditAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.primary,
  },
  creditProgress: {
    height: 8,
    backgroundColor: "rgba(0, 56, 216, 0.2)",
    borderRadius: 4,
    overflow: "hidden",
  },
  creditProgressBar: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  creditDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  creditDetail: {
    gap: 4,
  },
  creditDetailLabel: {
    fontSize: 12,
    color: COLORS.onPrimaryContainer,
  },
  creditDetailValue: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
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
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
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
    textAlign: "right",
    maxWidth: "60%",
  },
  addressText: {
    fontSize: 14,
    color: COLORS.onSurface,
    lineHeight: 20,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionCard: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  actionIconText: {
    fontSize: 24,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  actionDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
});
