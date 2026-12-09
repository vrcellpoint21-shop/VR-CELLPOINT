import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface InformationRequest {
  id: string;
  field: string;
  question: string;
  type: "text" | "document" | "clarification";
  isRequired: boolean;
  existingValue?: string;
  reason: string;
}

interface AdditionalInformationRequestScreenProps {
  applicationId: string;
  requests: InformationRequest[];
  onBack: () => void;
  onSubmit: (responses: Record<string, string>) => void;
  onUploadDocument: (requestId: string) => Promise<void>;
}

export function AdditionalInformationRequestScreen({
  applicationId,
  requests,
  onBack,
  onSubmit,
  onUploadDocument,
}: AdditionalInformationRequestScreenProps) {
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const updateResponse = (requestId: string, value: string) => {
    setResponses((prev) => ({ ...prev, [requestId]: value }));
  };

  const handleUpload = async (requestId: string) => {
    setUploadingId(requestId);
    try {
      await onUploadDocument(requestId);
      updateResponse(requestId, "uploaded");
    } finally {
      setUploadingId(null);
    }
  };

  const handleSubmit = () => {
    const requiredRequests = requests.filter((req) => req.isRequired);
    const allRequiredAnswered = requiredRequests.every(
      (req) => responses[req.id]?.trim()
    );

    if (allRequiredAnswered) {
      onSubmit(responses);
    }
  };

  const getRequestIcon = (type: InformationRequest["type"]): string => {
    switch (type) {
      case "text":
        return "âœï¸";
      case "document":
        return "ðŸ“„";
      case "clarification":
        return "â“";
      default:
        return "ðŸ“";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Additional Information</Text>
          <Text style={styles.headerSubtitle}>App ID: {applicationId}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>â„¹ï¸</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Information Required</Text>
            <Text style={styles.infoText}>
              We need some additional information to process your B2B application.
              Please provide the details below.
            </Text>
          </View>
        </View>

        <View style={styles.progressCard}>
          <Text style={styles.progressText}>
            {Object.keys(responses).length} of {requests.length} completed
          </Text>
        </View>

        {requests.map((request, index) => (
          <View key={request.id} style={styles.requestCard}>
            <View style={styles.requestHeader}>
              <View style={styles.requestIcon}>
                <Text style={styles.requestIconText}>
                  {getRequestIcon(request.type)}
                </Text>
              </View>
              <View style={styles.requestHeaderContent}>
                <Text style={styles.requestField}>{request.field}</Text>
                {request.isRequired && (
                  <View style={styles.requiredBadge}>
                    <Text style={styles.requiredText}>Required</Text>
                  </View>
                )}
              </View>
            </View>

            <Text style={styles.requestQuestion}>{request.question}</Text>

            <View style={styles.reasonBox}>
              <Text style={styles.reasonLabel}>Why we need this:</Text>
              <Text style={styles.reasonText}>{request.reason}</Text>
            </View>

            {request.existingValue && (
              <View style={styles.existingValueBox}>
                <Text style={styles.existingValueLabel}>Current value:</Text>
                <Text style={styles.existingValueText}>
                  {request.existingValue}
                </Text>
              </View>
            )}

            {request.type === "document" ? (
              <View style={styles.uploadSection}>
                {responses[request.id] === "uploaded" ? (
                  <View style={styles.uploadedBox}>
                    <Text style={styles.uploadedIcon}>âœ“</Text>
                    <Text style={styles.uploadedText}>Document uploaded</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => handleUpload(request.id)}
                    style={styles.uploadBtn}
                    disabled={uploadingId === request.id}
                  >
                    <Text style={styles.uploadBtnText}>
                      {uploadingId === request.id
                        ? "Uploading..."
                        : "Upload Document"}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <TextInput
                value={responses[request.id] || ""}
                onChangeText={(value) => updateResponse(request.id, value)}
                placeholder="Enter your response..."
                placeholderTextColor={COLORS.onSurfaceVariant}
                style={styles.textInput}
                multiline={request.type === "clarification"}
                numberOfLines={request.type === "clarification" ? 4 : 1}
              />
            )}
          </View>
        ))}

        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpText}>
            If you have questions about any of these requests, please contact
            our support team. We're here to help you complete your application.
          </Text>
          <Pressable style={styles.contactBtn}>
            <Text style={styles.contactBtnText}>Contact Support</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleSubmit}
          style={[
            styles.submitBtn,
            requests.filter((req) => req.isRequired).every((req) => responses[req.id]?.trim())
              ? styles.submitBtnEnabled
              : styles.submitBtnDisabled,
          ]}
        >
          <Text style={styles.submitBtnText}>Submit Information</Text>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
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
    gap: 6,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 16,
  },
  progressCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  progressText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  requestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  requestHeader: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  requestIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  requestIconText: {
    fontSize: 20,
  },
  requestHeaderContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  requestField: {
    fontSize: 15,
    fontWeight: "700",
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
  requestQuestion: {
    fontSize: 14,
    color: COLORS.onSurface,
    lineHeight: 20,
  },
  reasonBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  reasonLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  reasonText: {
    fontSize: 12,
    color: COLORS.onSurface,
    lineHeight: 16,
  },
  existingValueBox: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  existingValueLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onWarningContainer,
  },
  existingValueText: {
    fontSize: 12,
    color: COLORS.onWarningContainer,
    lineHeight: 16,
  },
  uploadSection: {
    marginTop: 4,
  },
  uploadedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.successContainer,
    borderRadius: 8,
    padding: 12,
  },
  uploadedIcon: {
    fontSize: 20,
    color: COLORS.success,
  },
  uploadedText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.success,
  },
  uploadBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  uploadBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
  textInput: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.onSurface,
    textAlignVertical: "top",
  },
  helpCard: {
    backgroundColor: COLORS.surfaceContainerHigh,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 16,
  },
  contactBtn: {
    backgroundColor: COLORS.surfaceContainerHighest,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  contactBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  submitBtnEnabled: {
    backgroundColor: COLORS.primary,
  },
  submitBtnDisabled: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
