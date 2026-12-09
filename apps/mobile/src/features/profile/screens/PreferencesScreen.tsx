import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

interface PreferencesScreenProps {
  onBack: () => void;
  onLogout: () => void;
}

const PREFS_STORAGE_KEY = "vrshop_notification_prefs_v1";

interface NotificationPrefs {
  orderUpdates: boolean;
  restockAlerts: boolean;
  whatsappInvoices: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  orderUpdates: true,
  restockAlerts: true,
  whatsappInvoices: true,
};

export function PreferencesScreen({ onBack, onLogout }: PreferencesScreenProps) {
  const insets = useSafeAreaInsets();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(PREFS_STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
        setPrefs({
          orderUpdates: parsed.orderUpdates ?? true,
          restockAlerts: parsed.restockAlerts ?? true,
          whatsappInvoices: parsed.whatsappInvoices ?? true,
        });
      })
      .catch(() => {
        // Ignore storage read errors in non-device environments
      });
    return () => {
      active = false;
    };
  }, []);

  const updatePref = (key: keyof NotificationPrefs, value: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      void SecureStore.setItemAsync(PREFS_STORAGE_KEY, JSON.stringify(next)).catch(
        () => {}
      );
      return next;
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Back to Profile"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>About App</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getBottomBarPadding(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.aboutCard}>
          <Text style={styles.sectionTitle}>About VRShop1</Text>
          <Text style={styles.aboutText}>
            VRShop1 supplies verified OEM &amp; service-pack mobile spare parts
            across India for both individual repairs and authorized B2B repair
            centres.
          </Text>
          <Text style={styles.versionText}>
            App Version 1.00
          </Text>
        </View>

        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutBtnText}>Sign Out of Account</Text>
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
  scrollContent: { padding: 16, gap: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  aboutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  toggleRowLast: {
    paddingBottom: 0,
    borderBottomWidth: 0,
  },
  toggleCopy: { flex: 1 },
  toggleTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  toggleSub: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  aboutText: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 19 },
  versionText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  logoutBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.errorContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onErrorContainer,
  },
});
