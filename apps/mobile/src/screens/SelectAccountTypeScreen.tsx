import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

type AccountType = "individual" | "business";

interface SelectAccountTypeScreenProps {
  onSelect: (type: AccountType) => void;
  onBack?: () => void;
}

export function SelectAccountTypeScreen({
  onSelect,
  onBack,
}: SelectAccountTypeScreenProps) {
  const [selectedType, setSelectedType] = useState<AccountType | null>(null);

  const handleContinue = () => {
    if (selectedType) {
      onSelect(selectedType);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>👤</Text>
          </View>
          <Text style={styles.title}>Select Account Type</Text>
          <Text style={styles.subtitle}>
            Choose the type of account that best describes you
          </Text>
        </View>

        {/* Account Type Cards */}
        <View style={styles.cardsContainer}>
          {/* Individual Account */}
          <Pressable
            onPress={() => setSelectedType("individual")}
            style={[
              styles.accountCard,
              selectedType === "individual" && styles.accountCardSelected,
            ]}
          >
            <View style={styles.radioOuter}>
              {selectedType === "individual" && <View style={styles.radioInner} />}
            </View>

            <View style={styles.cardContent}>
              <View style={styles.cardIconBox}>
                <Text style={styles.cardIcon}>🛒</Text>
              </View>
              <View style={styles.cardTextSection}>
                <Text style={styles.cardTitle}>Individual / Retail Customer</Text>
                <Text style={styles.cardDescription}>
                  Perfect for personal use and small purchases
                </Text>
              </View>
            </View>

            <View style={styles.featuresBox}>
              <Text style={styles.featuresTitle}>Features:</Text>
              <Text style={styles.featureItem}>• Retail pricing</Text>
              <Text style={styles.featureItem}>• Easy checkout</Text>
              <Text style={styles.featureItem}>• Quick registration</Text>
              <Text style={styles.featureItem}>• Standard delivery</Text>
            </View>
          </Pressable>

          {/* Business Account */}
          <Pressable
            onPress={() => setSelectedType("business")}
            style={[
              styles.accountCard,
              selectedType === "business" && styles.accountCardSelected,
            ]}
          >
            <View style={styles.radioOuter}>
              {selectedType === "business" && <View style={styles.radioInner} />}
            </View>

            <View style={styles.cardContent}>
              <View style={[styles.cardIconBox, styles.cardIconBoxBusiness]}>
                <Text style={styles.cardIcon}>🏢</Text>
              </View>
              <View style={styles.cardTextSection}>
                <Text style={styles.cardTitle}>Business / B2B Account</Text>
                <Text style={styles.cardDescription}>
                  Wholesale pricing for businesses and resellers
                </Text>
              </View>
            </View>

            <View style={[styles.featuresBox, styles.featuresBoxBusiness]}>
              <Text style={styles.featuresTitle}>Features:</Text>
              <Text style={styles.featureItem}>• Wholesale pricing</Text>
              <Text style={styles.featureItem}>• Credit facility</Text>
              <Text style={styles.featureItem}>• GST invoices</Text>
              <Text style={styles.featureItem}>• Bulk ordering</Text>
              <Text style={styles.featureItem}>• Dedicated support</Text>
            </View>

            <View style={styles.requirementsBadge}>
              <Text style={styles.requirementsText}>
                Requires business verification
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>ℹ️ Important Information</Text>
          <Text style={styles.infoText}>
            • Individual accounts are activated immediately{"\n"}
            • Business accounts require document verification (2-3 business days){"\n"}
            • You can upgrade to business account later from your profile
          </Text>
        </View>

        {/* Continue Button */}
        <Pressable
          onPress={handleContinue}
          style={[
            styles.continueButton,
            !selectedType && styles.continueButtonDisabled,
          ]}
          disabled={!selectedType}
        >
          <Text style={styles.continueButtonText}>
            Continue as {selectedType === "individual" ? "Individual" : "Business"}
          </Text>
        </Pressable>

        {/* Skip Option */}
        {onBack && (
          <Pressable onPress={onBack} style={styles.skipButton}>
            <Text style={styles.skipButtonText}>Go Back</Text>
          </Pressable>
        )}
      </ScrollView>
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
    padding: 24,
    gap: 24,
  },
  header: {
    alignItems: "center",
    gap: 12,
    marginTop: 20,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  cardsContainer: {
    gap: 16,
  },
  accountCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: COLORS.outlineVariant,
    gap: 16,
  },
  accountCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cardIconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  cardIconBoxBusiness: {
    backgroundColor: COLORS.successContainer,
  },
  cardIcon: {
    fontSize: 28,
  },
  cardTextSection: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  cardDescription: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  featuresBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  featuresBoxBusiness: {
    backgroundColor: COLORS.successContainer,
  },
  featuresTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  featureItem: {
    fontSize: 12,
    color: COLORS.onSurface,
    lineHeight: 18,
  },
  requirementsBadge: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 8,
    padding: 10,
  },
  requirementsText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onWarningContainer,
    textAlign: "center",
  },
  infoCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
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
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
});
