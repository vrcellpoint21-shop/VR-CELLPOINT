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

type ContentType = "terms" | "privacy" | "warranty";

interface TermsPrivacyWarrantyScreenProps {
  initialType?: ContentType;
  onBack: () => void;
}

export function TermsPrivacyWarrantyScreen({
  initialType = "terms",
  onBack,
}: TermsPrivacyWarrantyScreenProps) {
  const [selectedType, setSelectedType] = useState<ContentType>(initialType);

  const renderTermsContent = () => (
    <View style={styles.contentSection}>
      <Text style={styles.sectionTitle}>Terms & Conditions</Text>
      <Text style={styles.lastUpdated}>Last updated: January 2024</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Acceptance of Terms</Text>
        <Text style={styles.paragraph}>
          By accessing and using VRShop1 mobile app, you accept and agree to be
          bound by these Terms and Conditions. If you do not agree to these terms,
          please do not use our services.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. Use of Service</Text>
        <Text style={styles.paragraph}>
          You agree to use the app only for lawful purposes and in accordance with
          these Terms. You must not use the app:
        </Text>
        <Text style={styles.listItem}>
          ⬢ To violate any applicable local, state, or national law
        </Text>
        <Text style={styles.listItem}>
          ⬢ To transmit any false, misleading, or inaccurate information
        </Text>
        <Text style={styles.listItem}>
          ⬢ To interfere with or disrupt the app or servers
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. Account Registration</Text>
        <Text style={styles.paragraph}>
          To access certain features, you must register an account. You are
          responsible for maintaining the confidentiality of your account credentials
          and for all activities under your account.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>4. Product Information & Pricing</Text>
        <Text style={styles.paragraph}>
          We strive to provide accurate product information and pricing. However, we
          do not warrant that product descriptions, pricing, or other content is
          accurate, complete, or error-free. We reserve the right to correct errors
          and change prices without notice.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>5. Payment Terms</Text>
        <Text style={styles.paragraph}>
          All payments must be made through the approved payment methods. For B2B
          accounts with credit facility, payment terms will be specified in your
          account agreement.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>6. Returns & Refunds</Text>
        <Text style={styles.paragraph}>
          Please refer to our Return Policy for details on returns, exchanges, and
          refunds. Defective products may be returned within 7 days of delivery.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>7. Limitation of Liability</Text>
        <Text style={styles.paragraph}>
          VRShop1 shall not be liable for any indirect, incidental, special, or
          consequential damages arising from your use of the app or products purchased
          through it.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>8. Termination</Text>
        <Text style={styles.paragraph}>
          We may terminate or suspend your account immediately, without prior notice,
          for any breach of these Terms.
        </Text>
      </View>
    </View>
  );

  const renderPrivacyContent = () => (
    <View style={styles.contentSection}>
      <Text style={styles.sectionTitle}>Privacy Policy</Text>
      <Text style={styles.lastUpdated}>Last updated: January 2024</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Information We Collect</Text>
        <Text style={styles.paragraph}>
          We collect information you provide directly to us, including:
        </Text>
        <Text style={styles.listItem}>⬢ Name, email address, and phone number</Text>
        <Text style={styles.listItem}>⬢ Shipping and billing addresses</Text>
        <Text style={styles.listItem}>⬢ Payment information (processed securely)</Text>
        <Text style={styles.listItem}>⬢ Order history and preferences</Text>
        <Text style={styles.listItem}>⬢ Business details for B2B accounts</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. How We Use Your Information</Text>
        <Text style={styles.paragraph}>
          We use the information we collect to:
        </Text>
        <Text style={styles.listItem}>⬢ Process and fulfill your orders</Text>
        <Text style={styles.listItem}>⬢ Communicate with you about orders and services</Text>
        <Text style={styles.listItem}>⬢ Send promotional offers (with your consent)</Text>
        <Text style={styles.listItem}>⬢ Improve our products and services</Text>
        <Text style={styles.listItem}>⬢ Prevent fraud and ensure security</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. Information Sharing</Text>
        <Text style={styles.paragraph}>
          We do not sell your personal information. We may share your information
          with:
        </Text>
        <Text style={styles.listItem}>
          ⬢ Service providers who assist in operations
        </Text>
        <Text style={styles.listItem}>
          ⬢ Payment processors for transaction processing
        </Text>
        <Text style={styles.listItem}>
          ⬢ Shipping partners for order delivery
        </Text>
        <Text style={styles.listItem}>
          ⬢ Legal authorities when required by law
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>4. Data Security</Text>
        <Text style={styles.paragraph}>
          We implement appropriate security measures to protect your personal
          information. All payment data is encrypted using SSL technology and
          processed through PCI-DSS compliant payment gateways.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>5. Your Rights</Text>
        <Text style={styles.paragraph}>
          You have the right to:
        </Text>
        <Text style={styles.listItem}>⬢ Access your personal information</Text>
        <Text style={styles.listItem}>⬢ Correct inaccurate information</Text>
        <Text style={styles.listItem}>⬢ Request deletion of your data</Text>
        <Text style={styles.listItem}>⬢ Opt-out of marketing communications</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>6. Cookies & Tracking</Text>
        <Text style={styles.paragraph}>
          We use cookies and similar technologies to enhance your experience, analyze
          usage patterns, and deliver personalized content.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>7. Changes to Privacy Policy</Text>
        <Text style={styles.paragraph}>
          We may update this Privacy Policy from time to time. We will notify you of
          significant changes via email or app notification.
        </Text>
      </View>
    </View>
  );

  const renderWarrantyContent = () => (
    <View style={styles.contentSection}>
      <Text style={styles.sectionTitle}>Warranty Policy</Text>
      <Text style={styles.lastUpdated}>Last updated: January 2024</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Warranty Coverage</Text>
        <Text style={styles.paragraph}>
          All mobile spare parts sold by VRShop1 come with manufacturer warranty
          as specified on each product page. Standard warranty periods:
        </Text>
        <Text style={styles.listItem}>⬢ Displays: 6 months</Text>
        <Text style={styles.listItem}>⬢ Batteries: 3 months</Text>
        <Text style={styles.listItem}>⬢ Other components: 3-6 months</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. What's Covered</Text>
        <Text style={styles.paragraph}>
          The warranty covers manufacturing defects and malfunctions under normal use,
          including:
        </Text>
        <Text style={styles.listItem}>⬢ Component failure due to defects</Text>
        <Text style={styles.listItem}>⬢ Poor quality materials</Text>
        <Text style={styles.listItem}>⬢ Manufacturing flaws</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. What's Not Covered</Text>
        <Text style={styles.paragraph}>
          The warranty does not cover:
        </Text>
        <Text style={styles.listItem}>⬢ Physical damage or mishandling</Text>
        <Text style={styles.listItem}>⬢ Water damage or liquid exposure</Text>
        <Text style={styles.listItem}>⬢ Improper installation</Text>
        <Text style={styles.listItem}>⬢ Wear and tear from normal use</Text>
        <Text style={styles.listItem}>⬢ Unauthorized repairs or modifications</Text>
        <Text style={styles.listItem}>⬢ Damage during shipping (after delivery)</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>4. Warranty Claims Process</Text>
        <Text style={styles.paragraph}>
          To file a warranty claim:
        </Text>
        <Text style={styles.listItem}>
          1. Contact support with order number and issue description
        </Text>
        <Text style={styles.listItem}>2. Provide photos/videos of the defect</Text>
        <Text style={styles.listItem}>3. Ship the product back (if requested)</Text>
        <Text style={styles.listItem}>
          4. Receive replacement or refund within 7-10 business days
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>5. Installation Warranty</Text>
        <Text style={styles.paragraph}>
          We recommend professional installation. If you choose self-installation, the
          warranty remains valid only if the product is installed correctly following
          provided guidelines.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>6. Return Shipping</Text>
        <Text style={styles.paragraph}>
          For valid warranty claims, we provide prepaid return shipping labels. For
          claims determined to be non-warranty issues, the customer bears return
          shipping costs.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>7. Extended Warranty</Text>
        <Text style={styles.paragraph}>
          Extended warranty plans are available for select products at checkout.
          Contact sales for B2B bulk warranty options.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>8. Disclaimer</Text>
        <Text style={styles.paragraph}>
          This warranty is in lieu of all other warranties, express or implied. Our
          liability is limited to repair, replacement, or refund of the product
          purchase price.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Legal & Policies</Text>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabsRow}>
        {[
          { key: "terms" as ContentType, label: "Terms" },
          { key: "privacy" as ContentType, label: "Privacy" },
          { key: "warranty" as ContentType, label: "Warranty" },
        ].map((tab) => {
          const active = selectedType === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setSelectedType(tab.key)}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {selectedType === "terms" && renderTermsContent()}
        {selectedType === "privacy" && renderPrivacyContent()}
        {selectedType === "warranty" && renderWarrantyContent()}

        {/* Contact Card */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Questions or Concerns?</Text>
          <Text style={styles.contactText}>
            If you have any questions about these policies, please contact our support
            team at support@VRShop1.com or call +91-XXXX-XXXXXX.
          </Text>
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
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  tabsRow: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  contentSection: {
    gap: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  lastUpdated: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontStyle: "italic",
  },
  section: {
    gap: 8,
  },
  heading: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  paragraph: {
    fontSize: 13,
    color: COLORS.onSurface,
    lineHeight: 20,
  },
  listItem: {
    fontSize: 13,
    color: COLORS.onSurface,
    lineHeight: 20,
    paddingLeft: 8,
  },
  contactCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    marginTop: 8,
  },
  contactTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  contactText: {
    fontSize: 13,
    color: COLORS.onPrimaryContainer,
    lineHeight: 19,
  },
});
