import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
  const [currentMode, setCurrentMode] = useState<ScreenMode>(mode);

  const renderContent = () => {
    switch (currentMode) {
      case "offline":
        return (
          <View style={styles.contentContainer}>
            <View style={styles.iconCircle}>
              <Text style={styles.icon}>📡</Text>
            </View>
            <Text style={styles.title}>No Internet Connection</Text>
            <Text style={styles.description}>
              Looks like you're offline. Please check your internet connection and try
              again.
            </Text>
            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>💡 Quick Tips</Text>
              <Text style={styles.tipText}>
                • Check if WiFi or mobile data is enabled{"\n"}
                • Try switching between WiFi and mobile data{"\n"}
                • Move to a location with better signal
              </Text>
            </View>
            <Pressable onPress={onRetry} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Retry Connection</Text>
            </Pressable>
            <Pressable onPress={onContactSupport} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Contact Support</Text>
            </Pressable>
          </View>
        );

      case "maintenance":
        return (
          <View style={styles.contentContainer}>
            <View style={styles.iconCircle}>
              <Text style={styles.icon}>🔧</Text>
            </View>
            <Text style={styles.title}>Under Maintenance</Text>
            <Text style={styles.description}>
              We're currently performing scheduled maintenance to improve your
              experience. We'll be back shortly.
            </Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>⏱️ Expected Duration</Text>
              <Text style={styles.infoText}>
                Maintenance usually takes 30-60 minutes. We appreciate your patience.
              </Text>
            </View>
            <View style={styles.statusCard}>
              <Text style={styles.statusLabel}>Status:</Text>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Maintenance in Progress</Text>
            </View>
            <Pressable onPress={onRetry} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Check Status</Text>
            </Pressable>
            <Pressable onPress={onContactSupport} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Get Updates</Text>
            </Pressable>
          </View>
        );

      case "error":
        return (
          <View style={styles.contentContainer}>
            <View style={[styles.iconCircle, styles.iconCircleError]}>
              <Text style={styles.icon}>⚠️</Text>
            </View>
            <Text style={styles.title}>Oops! Something went wrong</Text>
            <Text style={styles.description}>
              We're experiencing technical difficulties. Our team has been notified and
              is working on a fix.
            </Text>
            <View style={styles.errorCard}>
              <Text style={styles.errorCode}>Error Code: ERR_500</Text>
              <Text style={styles.errorMessage}>
                Internal Server Error - Please try again later
              </Text>
            </View>
            <Pressable onPress={onRetry} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </Pressable>
            <Pressable onPress={onContactSupport} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Report Issue</Text>
            </Pressable>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      {/* Demo Mode Switcher (remove in production) */}
      <View style={styles.demoSwitcher}>
        <Text style={styles.demoLabel}>Demo Mode:</Text>
        {(["offline", "maintenance", "error"] as ScreenMode[]).map((m) => {
          const active = currentMode === m;
          return (
            <Pressable
              key={m}
              onPress={() => setCurrentMode(m)}
              style={[styles.demoChip, active && styles.demoChipActive]}
            >
              <Text style={[styles.demoChipText, active && styles.demoChipTextActive]}>
                {m}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.container}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  demoSwitcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  demoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  demoChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  demoChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  demoChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  demoChipTextActive: {
    color: COLORS.onPrimary,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  contentContainer: {
    alignItems: "center",
    gap: 16,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconCircleError: {
    backgroundColor: COLORS.errorContainer,
  },
  icon: {
    fontSize: 56,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  tipCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    width: "100%",
    marginTop: 8,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  tipText: {
    fontSize: 13,
    color: COLORS.onInfoContainer,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: COLORS.warningContainer,
    borderRadius: 14,
    padding: 16,
    gap: 6,
    width: "100%",
    marginTop: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onWarningContainer,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.onWarningContainer,
    lineHeight: 19,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.warning,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  errorCard: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    padding: 16,
    gap: 6,
    width: "100%",
    marginTop: 8,
  },
  errorCode: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.error,
    fontFamily: "monospace",
  },
  errorMessage: {
    fontSize: 13,
    color: COLORS.onErrorContainer,
    lineHeight: 19,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: "100%",
    marginTop: 16,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
    textAlign: "center",
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    width: "100%",
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },
});
