import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MobileUser, getTierLabel } from "../lib/auth";
import { SavedAddress } from "../lib/catalog";
import { COLORS } from "../theme/colors";

interface ProfileScreenProps {
  user: MobileUser;
  addresses: SavedAddress[];
  onBack: () => void;
  onAddAddress: (address: SavedAddress) => void;
  onOpenB2BStatus: () => void;
  onOpenNotifications?: () => void;
  onOpenQuickOrder?: () => void;
  onOpenCreditLedger?: () => void;
  onOpenSavedAddresses?: () => void;
  onOpenEditProfile?: () => void;
  onOpenHelpSupport?: () => void;
  onOpenPreferences?: () => void;
  onOpenSearch?: () => void;
  onOpenCompatibility?: () => void;
  onOpenWallet?: () => void;
  onOpenCoupons?: () => void;
  onOpenGSTInvoices?: () => void;
  onOpenBulkQuote?: () => void;
  onOpenCreditLimitRequest?: () => void;
  onOpenFAQ?: () => void;
  onOpenTerms?: () => void;
  onOpenAccountSettings?: () => void;
  onLogout: () => void;
}

export function ProfileScreen({
  user,
  addresses,
  onBack,
  onAddAddress,
  onOpenB2BStatus,
  onOpenNotifications,
  onOpenQuickOrder,
  onOpenCreditLedger,
  onOpenSavedAddresses,
  onOpenEditProfile,
  onOpenHelpSupport,
  onOpenPreferences,
  onOpenSearch,
  onOpenCompatibility,
  onOpenWallet,
  onOpenCoupons,
  onOpenGSTInvoices,
  onOpenBulkQuote,
  onOpenCreditLimitRequest,
  onOpenFAQ,
  onOpenTerms,
  onOpenAccountSettings,
  onLogout,
}: ProfileScreenProps) {
  const tier = getTierLabel(user.customerType);
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState("Shop");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const handleSaveAddress = () => {
    if (!line1.trim() || !city.trim() || !/^\d{6}$/.test(postalCode.trim())) {
      return;
    }
    onAddAddress({
      id: `addr-${Date.now()}`,
      label: label.trim() || "Shop",
      recipientName: user.fullName,
      phone: user.mobileNumber || "9876543210",
      line1: line1.trim(),
      city: city.trim(),
      state: "India",
      postalCode: postalCode.trim(),
      isDefault: addresses.length === 0,
    });
    setLine1("");
    setCity("");
    setPostalCode("");
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.card}>
          <Text style={styles.name}>{user.fullName}</Text>
          <Text style={styles.sub}>
            {user.email || user.mobileNumber || "Customer Account"}
          </Text>
          <View style={styles.tierPill}>
            <Text style={styles.tierText}>{tier.label}</Text>
          </View>
          <Pressable onPress={onOpenB2BStatus} style={styles.linkBtn}>
            <Text style={styles.linkBtnText}>View B2B Application Status →</Text>
          </Pressable>
          {onOpenQuickOrder ? (
            <Pressable onPress={onOpenQuickOrder} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>B2B Quick Order Pad (SKU) →</Text>
            </Pressable>
          ) : null}
          {onOpenCreditLedger ? (
            <Pressable onPress={onOpenCreditLedger} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>B2B Credit &amp; Ledger →</Text>
            </Pressable>
          ) : null}
          {onOpenNotifications ? (
            <Pressable onPress={onOpenNotifications} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Notifications &amp; Alerts →</Text>
            </Pressable>
          ) : null}
          {onOpenSavedAddresses ? (
            <Pressable onPress={onOpenSavedAddresses} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Manage Saved Addresses →</Text>
            </Pressable>
          ) : null}
          {onOpenEditProfile ? (
            <Pressable onPress={onOpenEditProfile} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Edit Profile &amp; Password →</Text>
            </Pressable>
          ) : null}
          {onOpenHelpSupport ? (
            <Pressable onPress={onOpenHelpSupport} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Help &amp; RMA Support →</Text>
            </Pressable>
          ) : null}
          {onOpenPreferences ? (
            <Pressable onPress={onOpenPreferences} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Notification Settings &amp; About →</Text>
            </Pressable>
          ) : null}
          {onOpenSearch ? (
            <Pressable onPress={onOpenSearch} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Advanced Search (SKU / Brand / Model) →</Text>
            </Pressable>
          ) : null}
          {onOpenCompatibility ? (
            <Pressable onPress={onOpenCompatibility} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Device Compatibility Checker →</Text>
            </Pressable>
          ) : null}
          {onOpenWallet ? (
            <Pressable onPress={onOpenWallet} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Wallet &amp; Store Credits →</Text>
            </Pressable>
          ) : null}
          {onOpenCoupons ? (
            <Pressable onPress={onOpenCoupons} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Coupons &amp; Promo Offers →</Text>
            </Pressable>
          ) : null}
          {onOpenGSTInvoices ? (
            <Pressable onPress={onOpenGSTInvoices} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>B2B GST Tax Invoices →</Text>
            </Pressable>
          ) : null}
          {onOpenBulkQuote ? (
            <Pressable onPress={onOpenBulkQuote} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Request B2B Bulk Quote →</Text>
            </Pressable>
          ) : null}
          {onOpenCreditLimitRequest ? (
            <Pressable onPress={onOpenCreditLimitRequest} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Request Credit Limit Increase →</Text>
            </Pressable>
          ) : null}
          {onOpenAccountSettings ? (
            <Pressable onPress={onOpenAccountSettings} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Account Settings →</Text>
            </Pressable>
          ) : null}
          {onOpenFAQ ? (
            <Pressable onPress={onOpenFAQ} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>FAQs &amp; Help Guides →</Text>
            </Pressable>
          ) : null}
          {onOpenTerms ? (
            <Pressable onPress={onOpenTerms} style={styles.linkBtn}>
              <Text style={styles.linkBtnText}>Terms, Privacy &amp; Warranty →</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Saved Addresses ({addresses.length})</Text>
            <Pressable onPress={() => setShowAdd((p) => !p)}>
              <Text style={styles.addLink}>{showAdd ? "Cancel" : "+ Add"}</Text>
            </Pressable>
          </View>

          {showAdd ? (
            <View style={styles.formStack}>
              <TextInput
                value={label}
                onChangeText={setLabel}
                placeholder="Label (Shop / Home)"
                style={styles.input}
              />
              <TextInput
                value={line1}
                onChangeText={setLine1}
                placeholder="Shop No, Street Address"
                style={styles.input}
              />
              <View style={styles.row2}>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder="City"
                  style={[styles.input, styles.half]}
                />
                <TextInput
                  value={postalCode}
                  onChangeText={setPostalCode}
                  placeholder="6-digit PIN"
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, styles.half]}
                />
              </View>
              <Pressable onPress={handleSaveAddress} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Save Address</Text>
              </Pressable>
            </View>
          ) : null}

          {addresses.length === 0 ? (
            <Text style={styles.emptyAddr}>No saved delivery addresses yet.</Text>
          ) : (
            addresses.map((addr) => (
              <View key={addr.id} style={styles.addrBox}>
                <Text style={styles.addrLabel}>{addr.label}</Text>
                <Text style={styles.addrLine}>
                  {addr.line1}, {addr.city} - {addr.postalCode}
                </Text>
              </View>
            ))
          )}
        </View>

        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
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
    gap: 8,
  },
  name: { fontSize: 18, fontWeight: "800", color: COLORS.onSurface },
  sub: { fontSize: 13, color: COLORS.onSurfaceVariant },
  tierPill: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierText: { fontSize: 11, fontWeight: "700", color: COLORS.onPrimaryContainer },
  linkBtn: { marginTop: 4 },
  linkBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  addLink: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  formStack: { gap: 8, marginTop: 4 },
  input: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  row2: { flexDirection: "row", gap: 8 },
  half: { flex: 1 },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  saveBtnText: { color: COLORS.onPrimary, fontSize: 13, fontWeight: "700" },
  emptyAddr: { fontSize: 12, color: COLORS.onSurfaceVariant },
  addrBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  addrLabel: { fontSize: 12, fontWeight: "700", color: COLORS.onSurface },
  addrLine: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  logoutBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.errorContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    color: COLORS.onErrorContainer,
    fontSize: 14,
    fontWeight: "700",
  },
});
