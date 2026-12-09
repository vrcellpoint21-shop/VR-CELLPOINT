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

interface B2BApplicationData {
  businessDetails: {
    businessName: string;
    businessType: string;
    contactPerson: string;
    email: string;
    phone: string;
  };
  businessAddress: {
    building: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  panDetails?: {
    panNumber: string;
    nameOnPAN: string;
  };
  gstDetails?: {
    gstinNumber: string;
    businessName: string;
    gstType: string;
  };
  documents: {
    name: string;
    isUploaded: boolean;
  }[];
}

interface B2BApplicationPreviewScreenProps {
  applicationData: B2BApplicationData;
  onBack: () => void;
  onEdit: (section: string) => void;
  onSubmit: () => void;
}

export function B2BApplicationPreviewScreen({
  applicationData,
  onBack,
  onEdit,
  onSubmit,
}: B2BApplicationPreviewScreenProps) {
  const uploadedDocs = applicationData.documents.filter((doc) => doc.isUploaded);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Review Application</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ðŸ‘ï¸</Text>
          <Text style={styles.infoText}>
            Please review your application carefully before submitting.
            You can edit any section by tapping the Edit button.
          </Text>
        </View>

        {/* Business Details */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Business Details</Text>
            <Pressable onPress={() => onEdit("business")}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Business Name</Text>
              <Text style={styles.detailValue}>
                {applicationData.businessDetails.businessName}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Business Type</Text>
              <Text style={styles.detailValue}>
                {applicationData.businessDetails.businessType}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Contact Person</Text>
              <Text style={styles.detailValue}>
                {applicationData.businessDetails.contactPerson}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={styles.detailValue}>
                {applicationData.businessDetails.email}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Phone</Text>
              <Text style={styles.detailValue}>
                {applicationData.businessDetails.phone}
              </Text>
            </View>
          </View>
        </View>

        {/* Business Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Business Address</Text>
            <Pressable onPress={() => onEdit("address")}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <Text style={styles.addressText}>
              {applicationData.businessAddress.building},{" "}
              {applicationData.businessAddress.street}
              {"\n"}
              {applicationData.businessAddress.city},{" "}
              {applicationData.businessAddress.state}{" "}
              {applicationData.businessAddress.pincode}
            </Text>
          </View>
        </View>

        {/* PAN Details */}
        {applicationData.panDetails && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>PAN Details</Text>
              <Pressable onPress={() => onEdit("pan")}>
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            </View>
            <View style={styles.card}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>PAN Number</Text>
                <Text style={styles.detailValue}>
                  {applicationData.panDetails.panNumber}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Name on PAN</Text>
                <Text style={styles.detailValue}>
                  {applicationData.panDetails.nameOnPAN}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* GST Details */}
        {applicationData.gstDetails && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>GST Details</Text>
              <Pressable onPress={() => onEdit("gst")}>
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            </View>
            <View style={styles.card}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>GSTIN</Text>
                <Text style={styles.detailValue}>
                  {applicationData.gstDetails.gstinNumber}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Registered Name</Text>
                <Text style={styles.detailValue}>
                  {applicationData.gstDetails.businessName}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>GST Type</Text>
                <Text style={styles.detailValue}>
                  {applicationData.gstDetails.gstType}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Documents */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Documents</Text>
            <Pressable onPress={() => onEdit("documents")}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <View style={styles.documentsHeader}>
              <Text style={styles.documentsCount}>
                {uploadedDocs.length} of {applicationData.documents.length} uploaded
              </Text>
            </View>
            <View style={styles.documentsList}>
              {applicationData.documents.map((doc, index) => (
                <View key={index} style={styles.documentItem}>
                  <Text style={styles.documentIcon}>
                    {doc.isUploaded ? "âœ“" : "â—‹"}
                  </Text>
                  <Text
                    style={[
                      styles.documentName,
                      doc.isUploaded && styles.documentNameUploaded,
                    ]}
                  >
                    {doc.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.termsCard}>
          <Text style={styles.termsTitle}>Terms & Conditions</Text>
          <Text style={styles.termsText}>
            By submitting this application, you confirm that all information
            provided is accurate and complete. You agree to our B2B terms of
            service and privacy policy.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={onSubmit} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>Submit Application</Text>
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
    gap: 20,
  },
  infoCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.infoContainer,
    borderRadius: 12,
    padding: 16,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  editText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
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
    fontSize: 13,
    color: COLORS.onSurface,
    lineHeight: 18,
  },
  documentsHeader: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  documentsCount: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  documentsList: {
    gap: 8,
  },
  documentItem: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  documentIcon: {
    fontSize: 16,
    color: COLORS.success,
  },
  documentName: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  documentNameUploaded: {
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  termsCard: {
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  termsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  termsText: {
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
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
