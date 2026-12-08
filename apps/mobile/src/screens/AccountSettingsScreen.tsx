import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

interface SettingsState {
  notifications: {
    orderUpdates: boolean;
    promotions: boolean;
    priceAlerts: boolean;
    newsletter: boolean;
  };
  privacy: {
    profileVisible: boolean;
    showPurchaseHistory: boolean;
  };
  preferences: {
    darkMode: boolean;
    language: string;
    currency: string;
  };
}

interface AccountSettingsScreenProps {
  onBack: () => void;
  onSave: (settings: SettingsState) => void;
  onClearCache?: () => void;
  onDeleteAccount?: () => void;
}

export function AccountSettingsScreen({
  onBack,
  onSave,
  onClearCache,
  onDeleteAccount,
}: AccountSettingsScreenProps) {
  const [settings, setSettings] = useState<SettingsState>({
    notifications: {
      orderUpdates: true,
      promotions: true,
      priceAlerts: false,
      newsletter: false,
    },
    privacy: {
      profileVisible: true,
      showPurchaseHistory: false,
    },
    preferences: {
      darkMode: false,
      language: "English",
      currency: "INR",
    },
  });

  const [hasChanges, setHasChanges] = useState(false);

  const updateNotification = (key: keyof SettingsState["notifications"], value: boolean) => {
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: value },
    }));
    setHasChanges(true);
  };

  const updatePrivacy = (key: keyof SettingsState["privacy"], value: boolean) => {
    setSettings((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, [key]: value },
    }));
    setHasChanges(true);
  };

  const updatePreference = (
    key: keyof SettingsState["preferences"],
    value: boolean | string
  ) => {
    setSettings((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, [key]: value },
    }));
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave(settings);
    setHasChanges(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Account Settings</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Notifications Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 Notifications</Text>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Order Updates</Text>
                <Text style={styles.settingDesc}>
                  Get notified about order status changes
                </Text>
              </View>
              <Switch
                value={settings.notifications.orderUpdates}
                onValueChange={(value) => updateNotification("orderUpdates", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Promotions & Offers</Text>
                <Text style={styles.settingDesc}>Receive promotional notifications</Text>
              </View>
              <Switch
                value={settings.notifications.promotions}
                onValueChange={(value) => updateNotification("promotions", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Price Alerts</Text>
                <Text style={styles.settingDesc}>Notify when prices drop</Text>
              </View>
              <Switch
                value={settings.notifications.priceAlerts}
                onValueChange={(value) => updateNotification("priceAlerts", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Newsletter</Text>
                <Text style={styles.settingDesc}>Weekly newsletter via email</Text>
              </View>
              <Switch
                value={settings.notifications.newsletter}
                onValueChange={(value) => updateNotification("newsletter", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>
          </View>
        </View>

        {/* Privacy Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔒 Privacy</Text>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Profile Visibility</Text>
                <Text style={styles.settingDesc}>Make profile visible to others</Text>
              </View>
              <Switch
                value={settings.privacy.profileVisible}
                onValueChange={(value) => updatePrivacy("profileVisible", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Purchase History</Text>
                <Text style={styles.settingDesc}>Show purchase history publicly</Text>
              </View>
              <Switch
                value={settings.privacy.showPurchaseHistory}
                onValueChange={(value) => updatePrivacy("showPurchaseHistory", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>
          </View>
        </View>

        {/* App Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Preferences</Text>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Dark Mode</Text>
                <Text style={styles.settingDesc}>Use dark theme</Text>
              </View>
              <Switch
                value={settings.preferences.darkMode}
                onValueChange={(value) => updatePreference("darkMode", value)}
                trackColor={{ false: COLORS.outlineVariant, true: COLORS.primary }}
                thumbColor={COLORS.surface}
              />
            </View>

            <View style={styles.divider} />

            <Pressable style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Language</Text>
                <Text style={styles.settingDesc}>{settings.preferences.language}</Text>
              </View>
              <Text style={styles.arrowIcon}>→</Text>
            </Pressable>

            <View style={styles.divider} />

            <Pressable style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Currency</Text>
                <Text style={styles.settingDesc}>{settings.preferences.currency}</Text>
              </View>
              <Text style={styles.arrowIcon}>→</Text>
            </Pressable>
          </View>
        </View>

        {/* Data & Storage */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💾 Data & Storage</Text>

          <Pressable onPress={onClearCache} style={styles.actionButton}>
            <Text style={styles.actionIcon}>🗑️</Text>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Clear Cache</Text>
              <Text style={styles.actionDesc}>Free up storage space</Text>
            </View>
            <Text style={styles.arrowIcon}>→</Text>
          </Pressable>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ Danger Zone</Text>

          <Pressable onPress={onDeleteAccount} style={styles.dangerButton}>
            <Text style={styles.dangerIcon}>🗑️</Text>
            <View style={styles.dangerInfo}>
              <Text style={styles.dangerLabel}>Delete Account</Text>
              <Text style={styles.dangerDesc}>
                Permanently delete your account and data
              </Text>
            </View>
            <Text style={styles.arrowIcon}>→</Text>
          </Pressable>
        </View>

        {/* Save Button */}
        {hasChanges && (
          <Pressable onPress={handleSave} style={styles.saveButton}>
            <Text style={styles.saveButtonText}>Save Changes</Text>
          </Pressable>
        )}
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
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  settingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingInfo: {
    flex: 1,
    gap: 4,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  settingDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
    marginLeft: 16,
  },
  arrowIcon: {
    fontSize: 18,
    color: COLORS.onSurfaceVariant,
    marginLeft: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  actionIcon: {
    fontSize: 24,
  },
  actionInfo: {
    flex: 1,
    gap: 2,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  actionDesc: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  dangerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  dangerIcon: {
    fontSize: 24,
  },
  dangerInfo: {
    flex: 1,
    gap: 2,
  },
  dangerLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.error,
  },
  dangerDesc: {
    fontSize: 12,
    color: COLORS.onErrorContainer,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
