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

type Permission = {
  id: string;
  icon: string;
  title: string;
  description: string;
  required: boolean;
  granted: boolean;
};

interface AppPermissionsScreenProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export function AppPermissionsScreen({
  onComplete,
  onSkip,
}: AppPermissionsScreenProps) {
  const [permissions, setPermissions] = useState<Permission[]>([
    {
      id: "notifications",
      icon: "🔔",
      title: "Notifications",
      description: "Get updates on orders, offers, and delivery status",
      required: false,
      granted: false,
    },
    {
      id: "location",
      icon: "📍",
      title: "Location",
      description: "Auto-detect your delivery address and find nearby stores",
      required: false,
      granted: false,
    },
    {
      id: "camera",
      icon: "📷",
      title: "Camera",
      description: "Scan QR codes and barcodes for quick product search",
      required: false,
      granted: false,
    },
    {
      id: "storage",
      icon: "💾",
      title: "Storage",
      description: "Save invoices and product images to your device",
      required: false,
      granted: false,
    },
  ]);

  const handlePermissionToggle = (id: string) => {
    setPermissions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, granted: !p.granted } : p))
    );
  };

  const handleGrantAll = () => {
    setPermissions((prev) => prev.map((p) => ({ ...p, granted: true })));
  };

  const handleContinue = () => {
    // In production, actually request permissions here
    onComplete();
  };

  const grantedCount = permissions.filter((p) => p.granted).length;
  const allGranted = grantedCount === permissions.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>🔐</Text>
          </View>
          <Text style={styles.title}>App Permissions</Text>
          <Text style={styles.subtitle}>
            Grant permissions to unlock the full experience
          </Text>
        </View>

        {/* Grant All Button */}
        {!allGranted && (
          <Pressable onPress={handleGrantAll} style={styles.grantAllButton}>
            <Text style={styles.grantAllButtonText}>✓ Grant All Permissions</Text>
          </Pressable>
        )}

        {/* Progress Indicator */}
        <View style={styles.progressCard}>
          <Text style={styles.progressText}>
            {grantedCount} of {permissions.length} permissions granted
          </Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                { width: `${(grantedCount / permissions.length) * 100}%` },
              ]}
            />
          </View>
        </View>

        {/* Permissions List */}
        <View style={styles.permissionsList}>
          {permissions.map((permission) => (
            <View key={permission.id} style={styles.permissionCard}>
              <View style={styles.permissionLeft}>
                <View style={styles.permissionIconBox}>
                  <Text style={styles.permissionIcon}>{permission.icon}</Text>
                </View>
                <View style={styles.permissionInfo}>
                  <Text style={styles.permissionTitle}>{permission.title}</Text>
                  <Text style={styles.permissionDescription}>
                    {permission.description}
                  </Text>
                  {permission.required && (
                    <View style={styles.requiredBadge}>
                      <Text style={styles.requiredText}>Required</Text>
                    </View>
                  )}
                </View>
              </View>

              <Pressable
                onPress={() => handlePermissionToggle(permission.id)}
                style={[
                  styles.toggle,
                  permission.granted && styles.toggleActive,
                ]}
              >
                <View
                  style={[
                    styles.toggleThumb,
                    permission.granted && styles.toggleThumbActive,
                  ]}
                />
              </Pressable>
            </View>
          ))}
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>🔒 Privacy & Security</Text>
          <Text style={styles.infoText}>
            • We only use permissions for the features described{"\n"}
            • Your data is encrypted and secure{"\n"}
            • You can change permissions anytime in Settings{"\n"}
            • Denying permissions won't affect core shopping features
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Pressable onPress={handleContinue} style={styles.continueButton}>
            <Text style={styles.continueButtonText}>
              {allGranted ? "All Set! Continue" : "Continue"}
            </Text>
          </Pressable>

          {onSkip && (
            <Pressable onPress={onSkip} style={styles.skipButton}>
              <Text style={styles.skipButtonText}>Skip for Now</Text>
            </Pressable>
          )}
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    gap: 20,
  },
  header: {
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    marginBottom: 10,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  grantAllButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  grantAllButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  progressText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceContainerHigh,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  permissionsList: {
    gap: 12,
  },
  permissionCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  permissionLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    flex: 1,
  },
  permissionIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionIcon: {
    fontSize: 24,
  },
  permissionInfo: {
    flex: 1,
    gap: 4,
  },
  permissionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  permissionDescription: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
  },
  requiredBadge: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  requiredText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.error,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.outlineVariant,
    padding: 2,
    justifyContent: "center",
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    alignSelf: "flex-end",
  },
  infoCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
});
