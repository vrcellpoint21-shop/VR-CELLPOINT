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
import { COLORS } from "../theme/colors";

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

interface FAQScreenProps {
  onBack: () => void;
  onContactSupport?: () => void;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: "1",
    category: "Orders",
    question: "How do I track my order?",
    answer: "You can track your order from the Orders section. Click on any order to view detailed tracking information including current status and estimated delivery date.",
  },
  {
    id: "2",
    category: "Orders",
    question: "Can I cancel my order?",
    answer: "Yes, you can cancel orders before they are shipped. Go to My Orders, select the order, and click Cancel Order. Refunds will be processed to your original payment method or wallet within 3-5 business days.",
  },
  {
    id: "3",
    category: "Orders",
    question: "What is the return/exchange policy?",
    answer: "We accept returns within 7 days of delivery for defective products. The item must be unused and in original packaging. Refunds are processed within 7-10 business days after quality check.",
  },
  {
    id: "4",
    category: "B2B",
    question: "How do I apply for a B2B wholesale account?",
    answer: "Navigate to Profile > B2B Registration. Fill in your business details including GST number and submit required documents. Our team will review and approve within 2-3 business days.",
  },
  {
    id: "5",
    category: "B2B",
    question: "What are the benefits of a B2B account?",
    answer: "B2B accounts get wholesale pricing, credit facility, GST invoices, quick order pad for bulk ordering, dedicated account manager, and priority support.",
  },
  {
    id: "6",
    category: "B2B",
    question: "How does the credit limit work?",
    answer: "Once approved, you'll receive a credit limit based on your business profile. You can place orders on credit and pay later via net banking or NEFT. Credit terms are typically 15-30 days.",
  },
  {
    id: "7",
    category: "Payment",
    question: "What payment methods are accepted?",
    answer: "We accept UPI, credit/debit cards, net banking, and wallet payments. B2B customers can also use credit facility and generate GST invoices.",
  },
  {
    id: "8",
    category: "Payment",
    question: "Is it safe to pay online?",
    answer: "Yes, all payments are processed through secure PCI-DSS compliant payment gateways with 256-bit SSL encryption. We never store your card details.",
  },
  {
    id: "9",
    category: "Products",
    question: "Are all products 100% original?",
    answer: "Yes, we source directly from authorized distributors and manufacturers. All products come with warranty and quality certificates.",
  },
  {
    id: "10",
    category: "Products",
    question: "How do I check phone compatibility?",
    answer: "Each product page has a compatibility checker. Enter your phone model to verify if the part is compatible. You can also contact support for assistance.",
  },
  {
    id: "11",
    category: "Shipping",
    question: "What are the shipping charges?",
    answer: "Shipping is free for orders above ₹500. For orders below ₹500, standard shipping charges of ₹50 apply. Express delivery available for ₹100 extra.",
  },
  {
    id: "12",
    category: "Shipping",
    question: "How long does delivery take?",
    answer: "Standard delivery takes 3-5 business days for metro cities and 5-7 days for other locations. Express delivery available in 1-2 days for select pin codes.",
  },
];

export function FAQScreen({ onBack, onContactSupport }: FAQScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = ["All", ...Array.from(new Set(FAQ_DATA.map((f) => f.category)))];

  const filteredFAQs = FAQ_DATA.filter((faq) => {
    const matchesSearch =
      !searchQuery ||
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" || faq.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>FAQs</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search questions..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesRow}
        >
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    active && styles.categoryChipTextActive,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredFAQs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>❓</Text>
            <Text style={styles.emptyTitle}>No FAQs found</Text>
            <Text style={styles.emptySub}>
              Try adjusting your search or category filter
            </Text>
          </View>
        ) : (
          <View style={styles.faqsContainer}>
            {filteredFAQs.map((faq) => {
              const isExpanded = expandedId === faq.id;
              return (
                <Pressable
                  key={faq.id}
                  onPress={() => setExpandedId(isExpanded ? null : faq.id)}
                  style={[styles.faqCard, isExpanded && styles.faqCardExpanded]}
                >
                  <View style={styles.faqHeader}>
                    <View style={styles.faqCategoryBadge}>
                      <Text style={styles.faqCategoryText}>{faq.category}</Text>
                    </View>
                    <Text style={styles.expandIcon}>{isExpanded ? "−" : "+"}</Text>
                  </View>

                  <Text style={styles.faqQuestion}>{faq.question}</Text>

                  {isExpanded && (
                    <Text style={styles.faqAnswer}>{faq.answer}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Still Need Help Card */}
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Still need help?</Text>
          <Text style={styles.helpText}>
            Can't find the answer you're looking for? Our support team is here to help
            you 24/7.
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
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  searchSection: {
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  categoriesRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  categoryChipTextActive: {
    color: COLORS.onPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  faqsContainer: {
    gap: 10,
  },
  faqCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  faqCardExpanded: {
    borderColor: COLORS.primary,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqCategoryBadge: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  faqCategoryText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
    textTransform: "uppercase",
  },
  expandIcon: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.primary,
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
    lineHeight: 20,
  },
  faqAnswer: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 19,
    marginTop: 4,
  },
  helpCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    marginTop: 8,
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
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  helpButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
