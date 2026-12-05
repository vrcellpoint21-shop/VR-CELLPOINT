import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { SavedAddress } from "../lib/catalog";
import { getBottomBarPadding } from "../lib/safe-area";
import { COLORS } from "../theme/colors";

interface SavedAddressesScreenProps {
  addresses: SavedAddress[];
  onBack: () => void;
  onAddAddress: (addr: SavedAddress) => void;
}

export function SavedAddressesScreen({
  addresses,
  onBack,
  onAddAddress,
}: SavedAddressesScreenProps) {
  const insets = useSafeAreaInsets();
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState("Shop");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("India");
  const [postalCode, setPostalCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    setError(null);
    if (!line1.trim() || !city.trim()) {
      setError("Enter street address and city.");
      return;
    }
    if (!/^\d{6}$/.test(postalCode.trim())) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }
    onAddAddress({
      id: `addr-${Date.now()}`,
      label: label.trim() || "Shop",
      recipientName: recipientName.trim() || "VRShop1 Buyer",
      phone: phone.trim() || "9876543210",
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim() || "India",
      postalCode: postalCode.trim(),
      isDefault: addresses.length === 0,
    });
    setRecipientName("");
    setPhone("");
    setLine1("");
    setCity("");
    setPostalCode("");
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Saved Addresses</Text>
          <Text style={styles.headerSub}>
            {addresses.length} delivery {addresses.length === 1 ? "location" : "locations"}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {showAdd ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Add New Address</Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Label (e.g. Main Shop, Branch 2, Home)"
              style={styles.input}
            />
            <TextInput
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="Recipient Name"
              style={styles.input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit Mobile Number"
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
            />
            <TextInput
              value={line1}
              onChangeText={setLine1}
              placeholder="Shop No, Street, Landmark"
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
            <TextInput
              value={stateName}
              onChangeText={setStateName}
              placeholder="State"
              style={styles.input}
            />
            <View style={styles.row2}>
              <Pressable
                onPress={() => setShowAdd(false)}
                style={[styles.secondaryBtn, styles.half]}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={[styles.saveBtn, styles.half]}>
                <Text style={styles.saveBtnText}>Save Address</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {addresses.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyTitle}>No saved addresses yet</Text>
            <Text style={styles.emptySub}>
              Add your shop or home delivery address for faster checkout.
            </Text>
          </View>
        ) : (
          addresses.map((addr) => (
            <View key={addr.id} style={styles.card}>
              <View style={styles.badgeRow}>
                <Text style={styles.addrLabel}>{addr.label}</Text>
                <View
                  style={[
                    styles.badge,
                    addr.isDefault ? styles.badgeDefault : styles.badgeBranch,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      addr.isDefault ? styles.badgeDefaultText : styles.badgeBranchText,
                    ]}
                  >
                    {addr.isDefault ? "Default" : "Branch"}
                  </Text>
                </View>
              </View>
              <Text style={styles.recipientText}>
                {addr.recipientName} · {addr.phone}
              </Text>
              <Text style={styles.addrLine}>
                {addr.line1}, {addr.city}, {addr.state} - {addr.postalCode}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {!showAdd ? (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
          ]}
        >
          <Pressable onPress={() => setShowAdd(true)} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>+ Add New Address</Text>
          </Pressable>
        </View>
      ) : null}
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
  headerCopy: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  errorText: { fontSize: 12, fontWeight: "600", color: COLORS.error },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  saveBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { color: COLORS.onPrimary, fontSize: 13, fontWeight: "700" },
  secondaryBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { color: COLORS.onSurface, fontSize: 13, fontWeight: "600" },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addrLabel: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeDefault: { backgroundColor: COLORS.primaryContainer },
  badgeBranch: { backgroundColor: COLORS.surfaceContainerLow },
  badgeText: { fontSize: 11, fontWeight: "700" },
  badgeDefaultText: { color: COLORS.onPrimaryContainer },
  badgeBranchText: { color: COLORS.onSurfaceVariant },
  recipientText: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  addrLine: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 19 },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptySub: { fontSize: 13, color: COLORS.onSurfaceVariant },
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
