import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

interface PreferencesScreenProps {
  onBack: () => void;
  onLogout: () => void;
}

export function PreferencesScreen({ onBack, onLogout }: PreferencesScreenProps) {
  const [orderUpdates, setOrderUpdates] = useState(true);
  const [restockAlerts, setRestockAlerts] = useState(true);
  const [whatsappInvoices, setWhatsappInvoices] = useState(true);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Preferences &amp; About</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Notification Settings</Text>

          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Order &amp; Dispatch Updates</Text>
              <Text style={styles.toggleSub}>AWB tracking, delivery &amp; RMA alerts</Text>
            </View>
            <Switch
              value={orderUpdates}
              onValueChange={setOrderUpdates}
              trackColor={{ true: COLORS.primary, false: COLORS.outlineVariant }}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>B2B Restock Alerts</Text>
              <Text style={styles.toggleSub}>Instant ping when OLEDs &amp; batteries restock</Text>
            </View>
            <Switch
              value={restockAlerts}
              onValueChange={setRestockAlerts}
              trackColor={{ true: COLORS.primary, false: COLORS.outlineVariant }}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>WhatsApp Invoice Copy</Text>
              <Text style={styles.toggleSub}>Send GST PDF after every order</Text>
            </View>
            <Switch
              value={whatsappInvoices}
              onValueChange={setWhatsappInvoices}
              trackColor={{ true: COLORS.primary, false: COLORS.outlineVariant }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About VRShop1</Text>
          <Text style={styles.aboutText}>
            VRShop1 supplies verified OEM &amp; service-pack mobile spare parts across India for both individual buyers and authorized B2B business partners.
          </Text>
          <Text style={styles.versionText}>App Version 2.4.0 (Build 2026.12)</Text>
        </View>

        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out of Account</Text>
        </Pressable>
      </ScrollView>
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
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
  },
  toggleCopy: { flex: 1, gap: 2 },
  toggleTitle: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  toggleSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  aboutText: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 19 },
  versionText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurfaceVariant },
  logoutBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.errorContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: { color: COLORS.onErrorContainer, fontSize: 14, fontWeight: "700" },
});
