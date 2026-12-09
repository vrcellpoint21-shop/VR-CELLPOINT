import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AccountSettingsState,
  DEFAULT_ACCOUNT_SETTINGS,
} from "../../../shared/api/session";
import { COLORS } from "../../../shared/theme/colors";

interface AccountSettingsScreenProps {
  initialSettings?: AccountSettingsState;
  onBack: () => void;
  onChange?: (settings: AccountSettingsState) => void;
  onSave: (settings: AccountSettingsState) => void;
  onClearCache?: () => void;
  onOpenTerms?: () => void;
}

export function AccountSettingsScreen({
  initialSettings,
  onBack,
  onChange,
  onSave,
  onClearCache,
  onOpenTerms,
}: AccountSettingsScreenProps) {
  const [settings, setSettings] = useState<AccountSettingsState>(
    initialSettings ?? DEFAULT_ACCOUNT_SETTINGS
  );
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings);
    }
  }, [initialSettings]);

  const commitUpdate = (next: AccountSettingsState) => {
    setSettings(next);
    setHasChanges(true);
    onChange?.(next);
  };

  const updatePrivacy = (
    key: keyof AccountSettingsState["privacy"],
    value: boolean
  ) => {
    commitUpdate({
      ...settings,
      privacy: { ...settings.privacy, [key]: value },
    });
  };

  const handleSave = () => {
    onSave(settings);
    setHasChanges(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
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
        {/* Privacy Settings */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <FontAwesome5 name="shield-alt" size={14} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Privacy</Text>
          </View>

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

        {/* Regional Defaults */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <FontAwesome5 name="sliders-h" size={14} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Preferences</Text>
          </View>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Language</Text>
                <Text style={styles.settingDesc}>English (Default)</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Currency</Text>
                <Text style={styles.settingDesc}>INR (â‚¹)</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Clear Cache Button (no heading) */}
        <Pressable onPress={onClearCache} style={styles.actionButton}>
          <View style={styles.iconCircle}>
            <FontAwesome5 name="broom" size={15} color={COLORS.primary} />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionLabel}>Clear Cache</Text>
            <Text style={styles.actionDesc}>Free up storage space</Text>
          </View>
          <FontAwesome5
            name="chevron-right"
            size={13}
            color={COLORS.onSurfaceVariant}
          />
        </Pressable>

        {/* Terms & Conditions */}
        {onOpenTerms ? (
          <Pressable onPress={onOpenTerms} style={styles.actionButton}>
            <View style={styles.iconCircle}>
              <FontAwesome5 name="file-contract" size={15} color={COLORS.primary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionLabel}>Terms &amp; Conditions</Text>
              <Text style={styles.actionDesc}>Privacy policy, RMA &amp; warranty terms</Text>
            </View>
            <FontAwesome5
              name="chevron-right"
              size={13}
              color={COLORS.onSurfaceVariant}
            />
          </Pressable>
        ) : null}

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
    gap: 18,
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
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
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 4,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
});
