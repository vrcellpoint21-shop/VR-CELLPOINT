import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface DocumentUpload {
  id: string;
  type: "pan" | "gst" | "address" | "incorporation" | "other";
  name: string;
  file?: {
    uri: string;
    name: string;
    size: number;
  };
  isRequired: boolean;
  isUploaded: boolean;
}

interface UploadBusinessDocumentsScreenProps {
  documents: DocumentUpload[];
  onBack: () => void;
  onUploadDocument: (documentId: string) => Promise<void>;
  onRemoveDocument: (documentId: string) => void;
  onContinue: () => void;
  onSaveAndExit?: () => void;
}

const getDocumentIcon = (type: DocumentUpload["type"]): string => {
  switch (type) {
    case "pan":
      return "ðŸ†”";
    case "gst":
      return "ðŸ“‹";
    case "address":
      return "ðŸ“";
    case "incorporation":
      return "ðŸ“„";
    default:
      return "ðŸ“Ž";
  }
};

export function UploadBusinessDocumentsScreen({
  documents,
  onBack,
  onUploadDocument,
  onRemoveDocument,
  onContinue,
  onSaveAndExit,
}: UploadBusinessDocumentsScreenProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const requiredDocuments = documents.filter((doc) => doc.isRequired);
  const optionalDocuments = documents.filter((doc) => !doc.isRequired);
  const uploadedCount = documents.filter((doc) => doc.isUploaded).length;
  const requiredUploadedCount = requiredDocuments.filter(
    (doc) => doc.isUploaded
  ).length;
  const allRequiredUploaded =
    requiredUploadedCount === requiredDocuments.length;

  const handleUpload = async (documentId: string) => {
    setUploadingId(documentId);
    try {
      await onUploadDocument(documentId);
    } finally {
      setUploadingId(null);
    }
  };

  const renderDocument = (document: DocumentUpload) => (
    <View
      key={document.id}
      style={[
        styles.documentCard,
        document.isUploaded && styles.documentCardUploaded,
      ]}
    >
      <View style={styles.documentIcon}>
        <Text style={styles.documentIconText}>
          {getDocumentIcon(document.type)}
        </Text>
      </View>
      <View style={styles.documentContent}>
        <View style={styles.documentHeader}>
          <Text style={styles.documentName}>{document.name}</Text>
          {document.isRequired && (
            <View style={styles.requiredBadge}>
              <Text style={styles.requiredText}>Required</Text>
            </View>
          )}
        </View>
        {document.file && (
          <Text style={styles.fileName}>
            {document.file.name} Â· {(document.file.size / 1024).toFixed(1)} KB
          </Text>
        )}
        <View style={styles.documentActions}>
          {document.isUploaded ? (
            <>
              <Text style={styles.uploadedText}>âœ“ Uploaded</Text>
              <Pressable onPress={() => onRemoveDocument(document.id)}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => handleUpload(document.id)}
              style={styles.uploadBtn}
              disabled={uploadingId === document.id}
            >
              <Text style={styles.uploadBtnText}>
                {uploadingId === document.id ? "Uploading..." : "Upload"}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Upload Documents</Text>
          <Text style={styles.headerSubtitle}>Step 5 of 5</Text>
        </View>
        {onSaveAndExit && (
          <Pressable onPress={onSaveAndExit}>
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>Upload Progress</Text>
          <Text style={styles.progressCount}>
            {uploadedCount} of {documents.length} uploaded
          </Text>
        </View>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${(uploadedCount / documents.length) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ðŸ“„</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Document Requirements</Text>
            <Text style={styles.infoText}>
              â€¢ Upload clear, readable copies{"\n"}
              â€¢ Supported formats: PDF, JPG, PNG{"\n"}
              â€¢ Max file size: 5 MB per document{"\n"}
              â€¢ Documents will be verified within 24-48 hours
            </Text>
          </View>
        </View>

        {/* Required Documents */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Required Documents ({requiredUploadedCount}/{requiredDocuments.length})
          </Text>
          <View style={styles.documentsList}>
            {requiredDocuments.map(renderDocument)}
          </View>
        </View>

        {/* Optional Documents */}
        {optionalDocuments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Optional Documents</Text>
            <Text style={styles.sectionHint}>
              Upload these to speed up verification
            </Text>
            <View style={styles.documentsList}>
              {optionalDocuments.map(renderDocument)}
            </View>
          </View>
        )}

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>ðŸ’¡ Quick Tip</Text>
          <Text style={styles.tipText}>
            Uploading all documents now will help us verify your account faster.
            You can also complete this later from your profile settings.
          </Text>
        </View>

        <View style={styles.secureCard}>
          <Text style={styles.secureIcon}>ðŸ”’</Text>
          <Text style={styles.secureText}>
            All documents are encrypted and stored securely. We use
            bank-level security to protect your business information.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={onContinue}
          style={[
            styles.continueBtn,
            !allRequiredUploaded && styles.continueBtnDisabled,
          ]}
          disabled={!allRequiredUploaded}
        >
          <Text
            style={[
              styles.continueBtnText,
              !allRequiredUploaded && styles.continueBtnTextDisabled,
            ]}
          >
            {allRequiredUploaded ? "Continue" : "Upload Required Documents"}
          </Text>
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
  headerCenter: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  saveText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    padding: 16,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  progressCount: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 3,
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
    fontSize: 24,
  },
  infoContent: {
    flex: 1,
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  sectionHint: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  documentsList: {
    gap: 12,
  },
  documentCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  documentCardUploaded: {
    backgroundColor: COLORS.successContainer,
    borderColor: COLORS.success,
  },
  documentIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  documentIconText: {
    fontSize: 24,
  },
  documentContent: {
    flex: 1,
    gap: 6,
  },
  documentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  documentName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  requiredBadge: {
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  requiredText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.error,
  },
  fileName: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  documentActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  uploadedText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.success,
  },
  removeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
  },
  uploadBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  uploadBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
  tipCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  tipText: {
    fontSize: 12,
    color: COLORS.onWarningContainer,
    lineHeight: 16,
  },
  secureCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 12,
    padding: 14,
  },
  secureIcon: {
    fontSize: 20,
  },
  secureText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    lineHeight: 15,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  continueBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  continueBtnDisabled: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
  continueBtnTextDisabled: {
    color: COLORS.onSurfaceVariant,
  },
});
