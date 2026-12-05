import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface OnboardingScreenProps {
  onFinish: () => void;
}

const SLIDES = [
  {
    badge: "GENUINE PARTS",
    title: "Explore Mobile Spare Parts",
    description:
      "Browse OLED displays, OEM batteries, charging boards, and cameras across major smartphone brands.",
  },
  {
    badge: "B2C & B2B",
    title: "Shop at Retail or Wholesale Prices",
    description:
      "Individual buyers enjoy instant retail checkout while verified repair shops unlock wholesale pricing.",
  },
  {
    badge: "MODEL MATCH",
    title: "Find Compatible Mobile Parts",
    description:
      "Filter spare parts by phone brand, exact device model, or SKU for zero guesswork.",
  },
  {
    badge: "FAST DISPATCH",
    title: "Order Easily & Track Deliveries",
    description:
      "Pay securely via Cashfree and track every fulfillment milestone in real time.",
  },
];

export function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);
  const current = SLIDES[stepIndex];
  const isLast = stepIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brandText}>VRShop1</Text>
        </View>
        <Pressable onPress={onFinish} hitSlop={8}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <View style={styles.tierPill}>
          <Text style={styles.tierPillText}>B2C Retail &amp; B2B Wholesale</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{current.badge}</Text>
        </View>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.description}>{current.description}</Text>

        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.badge}
              style={[styles.dot, idx === stepIndex && styles.dotActive]}
            />
          ))}
        </View>
      </View>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 16) },
        ]}
      >
        <Pressable
          onPress={() => {
            if (isLast) {
              onFinish();
            } else {
              setStepIndex((i) => i + 1);
            }
          }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>
            {isLast ? "Get Started →" : "Next"}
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
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  logo: { width: 38, height: 38, borderRadius: 10 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandText: { fontSize: 18, fontWeight: "800", color: COLORS.primary },
  skipText: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  center: { paddingHorizontal: 24, alignItems: "center", gap: 14 },
  tierPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tierPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  badge: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.onPrimaryContainer,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 22,
  },
  dots: { flexDirection: "row", gap: 8, marginTop: 10 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.outlineVariant,
  },
  dotActive: { width: 22, backgroundColor: COLORS.primary },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12 },
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 16, fontWeight: "700" },
});
