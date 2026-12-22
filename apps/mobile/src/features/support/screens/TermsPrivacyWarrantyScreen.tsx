import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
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
  const [selectedType, setSelectedType] = useState<ContentType>(
    initialType === "privacy" ? "terms" : initialType
  );
  const [returnPolicyTerms, setReturnPolicyTerms] = useState<string>(
    "Damaged, defective, or incorrect items may be returned or replaced within 7 days of delivery, subject to inspection in original packaging. Approved refunds are processed within 3–5 business days."
  );
  const [loadingPolicies, setLoadingPolicies] = useState(false);

  useEffect(() => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) return;
    let active = true;
    setLoadingPolicies(true);
    fetch(`${apiBase}/api/mobile/policies`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as {
          returnPolicyTerms?: string;
        };
        if (!active) return;
        if (typeof json.returnPolicyTerms === "string" && json.returnPolicyTerms.trim()) {
          setReturnPolicyTerms(json.returnPolicyTerms.trim());
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingPolicies(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const renderTermsContent = () => (
    <View style={styles.contentSection}>
      <Text style={styles.sectionTitle}>Terms &amp; Conditions</Text>
      <Text style={styles.lastUpdated}>Last updated: December 2026</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Acceptance of Terms</Text>
        <Text style={styles.paragraph}>
          By accessing and shopping through our mobile application, you agree to
          be bound by these Terms and Conditions. If you do not agree, please
          discontinue use of the app.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. Account &amp; Eligibility</Text>
        <Text style={styles.paragraph}>
          You are responsible for maintaining the confidentiality of your account
          credentials and for all orders and activities placed through your
          account.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. Product Information &amp; Pricing</Text>
        <Text style={styles.paragraph}>
          All prices, offers, and product availability are subject to change
          without prior notice. In the event of an inadvertent pricing or stock
          error, we reserve the right to cancel or adjust the order and notify
          you promptly.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>4. Orders &amp; Payments</Text>
        <Text style={styles.paragraph}>
          Orders are confirmed upon successful payment authorization or Cash on
          Delivery confirmation. Approved business (B2B) accounts may also use
          assigned credit terms where applicable.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>5. Shipping &amp; Delivery</Text>
        <Text style={styles.paragraph}>
          Estimated delivery timelines vary by pin code and courier availability.
          Tracking details are available in the Orders section once dispatched.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>6. Returns, Replacements &amp; Refunds</Text>
        <Text style={styles.paragraph}>{returnPolicyTerms}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>7. Permitted Use</Text>
        <Text style={styles.paragraph}>
          You agree not to misuse the application, submit false information, or
          interfere with platform operations or security.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>8. Limitation of Liability</Text>
        <Text style={styles.paragraph}>
          Our liability for any product purchased is limited to replacement,
          repair, or refund of the purchase price as applicable under our return
          and warranty policies.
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
      <Text style={styles.sectionTitle}>Return &amp; Refund Policy</Text>
      <Text style={styles.lastUpdated}>Managed by Store Admin</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Return &amp; Refund Policy</Text>
        <Text style={styles.paragraph}>{returnPolicyTerms}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. How to Raise a Claim</Text>
        <Text style={styles.listItem}>
          1. Open Help &amp; RMA Support from your Account or Orders screen
        </Text>
        <Text style={styles.listItem}>
          2. Tap New RMA Claim and enter your order number and Product ID
        </Text>
        <Text style={styles.listItem}>
          3. Attach defect details so our team can schedule pickup and replacement or refund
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
          { key: "terms" as ContentType, label: "Terms & Conditions" },
          { key: "warranty" as ContentType, label: "Return & Refund Policy" },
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
        {loadingPolicies ? (
          <View style={{ paddingVertical: 12, alignItems: "center" }}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        ) : null}
        {selectedType === "terms" && renderTermsContent()}
        {selectedType === "warranty" && renderWarrantyContent()}

        {/* Contact Card */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Questions or Concerns?</Text>
          <Text style={styles.contactText}>
            If you have any questions about these policies, please contact our support
            team at support@VR Mall.com or call +91-XXXX-XXXXXX.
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
