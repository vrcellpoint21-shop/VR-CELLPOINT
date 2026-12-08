import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MobileUser } from "../lib/auth";
import { getApiBaseUrl } from "../lib/api";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface EditProfileScreenProps {
  user: MobileUser;
  accessToken: string;
  onBack: () => void;
  onSaved: (updated: Pick<MobileUser, "fullName" | "email">) => void;
}

type SaveResult = { ok: true } | { ok: false; error: string };

export function EditProfileScreen({
  user,
  accessToken,
  onBack,
  onSaved,
}: EditProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const apiBase = getApiBaseUrl();

  // Personal info
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  // State
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // ── Client-side validation ─────────────────────────────────────────────
  const validate = (): string | null => {
    if (fullName.trim().length < 2) return "Full name must be at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
    if (newPassword) {
      if (newPassword.length < 8) return "New password must be at least 8 characters.";
      if (newPassword !== confirmPassword) return "New passwords do not match.";
      if (!currentPassword) return "Enter your current password to set a new one.";
    }
    return null;
  };

  // ── Save handler ──────────────────────────────────────────────────────
  const handleSave = async () => {
    setError(null);
    setSuccess(null);

    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    // Build payload — only send fields that changed
    const payload: Record<string, string> = {};
    if (fullName.trim() !== user.fullName) payload.fullName = fullName.trim();
    if (email.trim().toLowerCase() !== user.email.toLowerCase())
      payload.email = email.trim().toLowerCase();
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    if (Object.keys(payload).length === 0) {
      setError("No changes detected.");
      return;
    }

    setSaving(true);
    try {
      let result: SaveResult = { ok: true };

      if (apiBase) {
        const res = await fetch(`${apiBase}/api/mobile/profile`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(payload),
        });
        const json = (await res.json()) as {
          profile?: { fullName: string; email: string };
          error?: string;
        };

        if (!res.ok) {
          result = { ok: false, error: json.error ?? "Unable to save changes." };
        } else if (json.profile) {
          onSaved({ fullName: json.profile.fullName, email: json.profile.email });
          result = { ok: true };
        }
      } else {
        // No API — optimistically update
        onSaved({ fullName: fullName.trim(), email: email.trim().toLowerCase() });
      }

      if (!result.ok) {
        setError(result.error);
        return;
      }

      // Reset password fields on success
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Profile updated successfully.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Edit Profile &amp; Security</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Error / success banners */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {success ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        ) : null}

        {/* ── Personal information ──────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            style={styles.input}
            returnKeyType="next"
          />

          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.inputLocked}>
            <Text style={styles.inputLockedText}>{user.mobileNumber}</Text>
            <View style={styles.lockedBadge}>
              <Text style={styles.lockedBadgeText}>Verified</Text>
            </View>
          </View>
          <Text style={styles.helperText}>
            Mobile number cannot be changed. Contact support to update it.
          </Text>

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email Address"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            returnKeyType="done"
          />
        </View>

        {/* ── Change password ───────────────────────────────────────── */}
        <View style={styles.card}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Change Password</Text>
            <Pressable
              onPress={() => setShowPasswords((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPasswords ? "Hide password fields" : "Show password fields"}
            >
              <Text style={styles.toggleText}>
                {showPasswords ? "Cancel" : "Change"}
              </Text>
            </Pressable>
          </View>

          {showPasswords ? (
            <>
              <Text style={styles.label}>Current Password</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="••••••••"
                secureTextEntry
                style={styles.input}
                returnKeyType="next"
              />

              <Text style={styles.label}>New Password</Text>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Minimum 8 characters"
                secureTextEntry
                style={styles.input}
                returnKeyType="next"
              />

              <Text style={styles.label}>Confirm New Password</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter new password"
                secureTextEntry
                style={styles.input}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />

              {/* Password strength hint */}
              {newPassword.length > 0 ? (
                <View style={styles.strengthRow}>
                  {[8, 10, 14].map((len, i) => (
                    <View
                      key={i}
                      style={[
                        styles.strengthBar,
                        newPassword.length >= len && styles.strengthBarFilled,
                      ]}
                    />
                  ))}
                  <Text style={styles.strengthLabel}>
                    {newPassword.length < 8
                      ? "Too short"
                      : newPassword.length < 10
                      ? "Fair"
                      : newPassword.length < 14
                      ? "Good"
                      : "Strong"}
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <Text style={styles.passwordPlaceholder}>
              ••••••••••••  (tap Change to update)
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={styles.primaryBtn}
          accessibilityRole="button"
        >
          {saving ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.primaryBtnText}>Save Changes</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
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
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", color: COLORS.onErrorContainer },
  successBanner: {
    backgroundColor: COLORS.successContainer,
    borderRadius: 12,
    padding: 12,
  },
  successText: { fontSize: 13, fontWeight: "600", color: COLORS.onSuccessContainer },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface, marginBottom: 2 },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  toggleText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  inputLocked: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainer,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  inputLockedText: { fontSize: 14, color: COLORS.onSurfaceVariant },
  lockedBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  lockedBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: -4,
  },
  passwordPlaceholder: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    letterSpacing: 2,
    paddingVertical: 4,
  },
  strengthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.outlineVariant,
  },
  strengthBarFilled: { backgroundColor: COLORS.primary },
  strengthLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    minWidth: 48,
    textAlign: "right",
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
