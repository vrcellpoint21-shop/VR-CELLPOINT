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
import { COLORS } from "../theme/colors";

type EmptyStateType =
  | "cart"
  | "wishlist"
  | "orders"
  | "search"
  | "notifications"
  | "addresses"
  | "wallet"
  | "network";

interface EmptyStatesScreenProps {
  onBack: () => void;
}

const EMPTY_STATES: Record<
  EmptyStateType,
  { icon: string; title: string; description: string; actionLabel: string }
> = {
  cart: {
    icon: "🛒",
    title: "Your cart is empty",
    description:
      "Browse mobile spare parts on Home and add displays, batteries, or boards to get started.",
    actionLabel: "Browse Products",
  },
  wishlist: {
    icon: "♡",
    title: "Your wishlist is empty",
    description:
      "Save your favorite products here to buy them later. Heart icon on product pages adds items to wishlist.",
    actionLabel: "Discover Products",
  },
  orders: {
    icon: "📦",
    title: "No orders yet",
    description:
      "You haven't placed any orders. Start shopping for mobile spare parts and your orders will appear here.",
    actionLabel: "Start Shopping",
  },
  search: {
    icon: "🔍",
    title: "No products found",
    description:
      "We couldn't find any products matching your search. Try different keywords or check the spelling.",
    actionLabel: "Clear Search",
  },
  notifications: {
    icon: "🔔",
    title: "No notifications",
    description:
      "You're all caught up! Notifications about orders, promotions, and updates will appear here.",
    actionLabel: "Go to Home",
  },
  addresses: {
    icon: "📍",
    title: "No saved addresses",
    description:
      "Add delivery addresses to quickly checkout. You can manage multiple addresses for home, office, etc.",
    actionLabel: "Add Address",
  },
  wallet: {
    icon: "💳",
    title: "No transactions",
    description:
      "Your wallet transaction history is empty. Add money or make a purchase to see transactions here.",
    actionLabel: "Add Money",
  },
  network: {
    icon: "📡",
    title: "No internet connection",
    description:
      "Please check your internet connection and try again. Some features may not work without connectivity.",
    actionLabel: "Retry",
  },
};

export function EmptyStatesScreen({ onBack }: EmptyStatesScreenProps) {
  const [selectedState, setSelectedState] = useState<EmptyStateType>("cart");

  const currentState = EMPTY_STATES[selectedState];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Empty States Showcase</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* State Selector */}
        <View style={styles.selectorCard}>
          <Text style={styles.selectorTitle}>Select State to Preview</Text>
          <View style={styles.stateGrid}>
            {Object.keys(EMPTY_STATES).map((key) => {
              const stateKey = key as EmptyStateType;
              const active = selectedState === stateKey;
              return (
                <Pressable
                  key={stateKey}
                  onPress={() => setSelectedState(stateKey)}
                  style={[styles.stateChip, active && styles.stateChipActive]}
                >
                  <Text
                    style={[
                      styles.stateChipText,
                      active && styles.stateChipTextActive,
                    ]}
                  >
                    {stateKey}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Empty State Preview */}
        <View style={styles.previewCard}>
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyIcon}>{currentState.icon}</Text>
            <Text style={styles.emptyTitle}>{currentState.title}</Text>
            <Text style={styles.emptyDescription}>{currentState.description}</Text>
            <Pressable style={styles.emptyAction}>
              <Text style={styles.emptyActionText}>{currentState.actionLabel}</Text>
            </Pressable>
          </View>
        </View>

        {/* Usage Guide */}
        <View style={styles.guideCard}>
          <Text style={styles.guideTitle}>📖 Implementation Guide</Text>
          <View style={styles.guideContent}>
            <Text style={styles.guideText}>
              <Text style={styles.guideBold}>Usage:</Text> Empty states are shown when
              a list or collection has no items to display.
            </Text>
            <Text style={styles.guideText}>
              <Text style={styles.guideBold}>Best Practices:</Text>
            </Text>
            <Text style={styles.guideListItem}>
              • Use friendly, conversational language
            </Text>
            <Text style={styles.guideListItem}>
              • Include a relevant icon or illustration
            </Text>
            <Text style={styles.guideListItem}>
              • Provide a clear action button to help users proceed
            </Text>
            <Text style={styles.guideListItem}>
              • Explain why the state is empty and what can be done
            </Text>
          </View>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  selectorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  selectorTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  stateGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  stateChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  stateChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stateChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  stateChipTextActive: {
    color: COLORS.onPrimary,
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    minHeight: 300,
    justifyContent: "center",
  },
  emptyStateContainer: {
    alignItems: "center",
    gap: 12,
  },
  emptyIcon: {
    fontSize: 64,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  emptyAction: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  emptyActionText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  guideCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  guideTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  guideContent: {
    gap: 8,
  },
  guideText: {
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 19,
  },
  guideBold: {
    fontWeight: "700",
  },
  guideListItem: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
    paddingLeft: 8,
  },
});
