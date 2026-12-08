import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../lib/api";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

type ScreenMode = "offline" | "maintenance" | "error";

interface OfflineMaintenanceScreenProps {
  mode?: ScreenMode;
  onRetry?: () => void;
  onContactSupport?: () => void;
}

export function OfflineMaintenanceScreen({
  mode = "offline",
  onRetry,
  onContactSupport,
}: OfflineMaintenanceScreenProps) {
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleRetryConnection = async () => {
    setStatusNote(null);
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      onRetry?.();
      return;
    }

    setChecking(true);
    try {
      const res = await fetch(`${apiBase}/api/health`);
      if (res.ok) {
        onRetry?.();
        return;
      }
      setStatusNote(
        `Server returned status ${res.status}. Please try again shortly.`
      );
    } catch {
      setStatusNote("Still unable to reach VRShop1 servers. Check your network.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        {onRetry ? (
          <Pressable
            onPress={onRetry}
            style={styles.backBtn}
            accessibilityLabel="Back to Home"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
        ) : null}
        <Text style={styles.headerTitle}>Connection &amp; Maintenance</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getBottomBarPadding(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {statusNote ? (
          <View style={styles.statusBanner}>
            <Text style={styles.statusBannerText}>{statusNote}</Text>
          </View>
        ) : null}

        {/* No Internet Connection State */}
        <View style={styles.card}>
          <View style={[styles.iconCircle, styles.iconCircleError]}>
            <FontAwesome5 name="wifi" size={26} color={COLORS.error} />
          </View>
          <Text style={styles.cardTitle}>
            {mode === "error"
              ? "Connection Interrupted"
              : "No Internet Connection"}
          </Text>
          <Text style={styles.cardDesc}>
            Check your Wi-Fi or mobile data to load live spare part stock and
            wholesale pricing.
          </Text>
          <Pressable
            onPress={handleRetryConnection}
            disabled={checking}
            style={styles.primaryBtn}
          >
            {checking ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={styles.primaryBtnText}>↻ Retry Connection</Text>
            )}
          </Pressable>
        </View>

        {/* Scheduled Maintenance State */}
        <View style={styles.card}>
          <View style={[styles.iconCircle, styles.iconCircleWarning]}>
            <FontAwesome5 name="tools" size={26} color={COLORS.warning} />
          </View>
          <Text style={styles.cardTitle}>Scheduled Maintenance</Text>
          <Text style={styles.cardDesc}>
            VRShop1 is updating warehouse stock. Live ordering resumes shortly.
          </Text>
          <View style={styles.etaBox}>
            <Text style={styles.etaLabel}>Status</Text>
            <Text style={styles.etaValue}>Warehouse Sync</Text>
          </View>
          {onContactSupport ? (
            <Pressable onPress={onContactSupport} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>
                Contact Urgent B2B Desk
              </Text>
            </Pressable>
          ) : null}
        </View>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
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
  statusBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  statusBannerText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleError: { backgroundColor: COLORS.errorContainer },
  iconCircleWarning: { backgroundColor: COLORS.warningContainer },
  iconGlyph: { fontSize: 28 },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 19,
  },
  primaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },
  etaBox: {
    width: "100%",
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  etaLabel: { fontSize: 12, color: COLORS.onSurfaceVariant },
  etaValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  secondaryBtn: {
    width: "100%",
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
});
