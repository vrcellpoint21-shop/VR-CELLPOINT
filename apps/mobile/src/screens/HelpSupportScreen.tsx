import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface HelpSupportScreenProps {
  onBack: () => void;
  onOpenReturnRequest?: () => void;
  onOpenB2BStatus?: () => void;
}

export function HelpSupportScreen({
  onBack,
  onOpenReturnRequest,
  onOpenB2BStatus,
}: HelpSupportScreenProps) {
  const insets = useSafeAreaInsets();
  const [chatPinged, setChatPinged] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Help &amp; RMA Support</Text>
          <Text style={styles.headerSub}>Avg. response: 15 mins • Mon–Sat</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.ticketCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.ticketId}>#TKT-4821</Text>
            <View style={styles.ticketPill}>
              <Text style={styles.ticketPillText}>RMA In Review</Text>
            </View>
          </View>
          <Text style={styles.ticketTitle}>Display Warranty &amp; Replacement Desk</Text>
          <Text style={styles.ticketDesc}>
            Keep the original VRShop1 warranty seal and protective film intact before requesting pickup.
          </Text>
        </View>

        <View style={styles.grid2}>
          <Pressable
            onPress={onOpenReturnRequest}
            style={styles.actionCard}
          >
            <Text style={styles.actionTitle}>New RMA Claim</Text>
            <Text style={styles.actionSub}>DOA or defect</Text>
          </Pressable>
          <Pressable
            onPress={onOpenB2BStatus}
            style={styles.actionCard}
          >
            <Text style={styles.actionTitle}>GST &amp; Billing</Text>
            <Text style={styles.actionSub}>B2B &amp; invoice help</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Warranty &amp; Testing Rules</Text>
          <View style={styles.faqItem}>
            <Text style={styles.faqQ}>How to test OLED displays before gluing?</Text>
            <Text style={styles.faqA}>
              Connect the flex cable to the motherboard and test touch, brightness, and dead pixels for 5 minutes before removing the protective film or warranty stamp.
            </Text>
          </View>
          <View style={styles.faqItem}>
            <Text style={styles.faqQ}>What voids the replacement warranty?</Text>
            <Text style={styles.faqA}>
              Physical cracks, torn flex cables, adhesive residue, or tampered VRShop1 security seals are not eligible for RMA.
            </Text>
          </View>
        </View>

        {chatPinged ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerText}>
              Support ticket queued — a VRShop1 specialist will reply shortly.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={() => setChatPinged(true)}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Chat with Support</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ticketId: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  ticketPill: {
    backgroundColor: COLORS.warningContainer,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ticketPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  ticketTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  ticketDesc: { fontSize: 12, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  grid2: { flexDirection: "row", gap: 12 },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 4,
  },
  actionTitle: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  actionSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  faqItem: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
    gap: 4,
  },
  faqQ: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  faqA: { fontSize: 12, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  infoBanner: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    padding: 12,
  },
  infoBannerText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
