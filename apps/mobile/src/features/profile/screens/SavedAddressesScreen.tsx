import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { SavedAddress } from "../../catalog/services/catalog";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

interface SavedAddressesScreenProps {
  addresses: SavedAddress[];
  defaultRecipientName?: string;
  defaultPhone?: string;
  onBack: () => void;
  onAddAddress: (addr: SavedAddress) => void;
  onSelectDefaultAddress?: (addressId: string) => void;
  onDeleteAddress?: (addressId: string) => void;
}

export function SavedAddressesScreen({
  addresses,
  defaultRecipientName = "",
  defaultPhone = "",
  onBack,
  onAddAddress,
  onSelectDefaultAddress,
  onDeleteAddress,
}: SavedAddressesScreenProps) {
  const insets = useSafeAreaInsets();
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState("Shop");
  const [recipientName, setRecipientName] = useState(defaultRecipientName);
  const [phone, setPhone] = useState(
    defaultPhone.replace(/\D/g, "").slice(-10)
  );
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [areaSuggestions, setAreaSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (showAdd) {
      if (!recipientName.trim() && defaultRecipientName) {
        setRecipientName(defaultRecipientName);
      }
      if (!phone.trim() && defaultPhone) {
        setPhone(defaultPhone.replace(/\D/g, "").slice(-10));
      }
    }
  }, [showAdd, defaultRecipientName, defaultPhone]);

  useEffect(() => {
    const pin = postalCode.trim();
    if (!/^\d{6}$/.test(pin)) {
      setAreaSuggestions([]);
      setPinStatus(null);
      setPinLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    setPinLoading(true);
    setPinStatus(null);

    void fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as Array<{
          Status?: string;
          PostOffice?: Array<{
            Name?: string;
            District?: string;
            Block?: string;
            State?: string;
          }>;
        }>;
        const first = json?.[0];
        if (
          first?.Status === "Success" &&
          Array.isArray(first.PostOffice) &&
          first.PostOffice.length > 0
        ) {
          const po = first.PostOffice[0];
          const detectedCity = (po.District || po.Block || "").trim();
          const detectedState = (po.State || "").trim();
          if (detectedCity) setCity(detectedCity);
          if (detectedState) setStateName(detectedState);
          const areas = Array.from(
            new Set(
              first.PostOffice.map((p) => (p.Name ?? "").trim()).filter(Boolean)
            )
          ).slice(0, 6);
          setAreaSuggestions(areas);
          setPinStatus(
            detectedCity && detectedState
              ? `Detected: ${detectedCity}, ${detectedState}`
              : null
          );
        } else {
          setAreaSuggestions([]);
          setPinStatus("PIN code not found. Enter City & State manually.");
        }
      })
      .catch(() => {
        // Ignore transient or aborted lookup
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted) {
          setPinLoading(false);
        }
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [postalCode]);

  const handleApplyAreaSuggestion = (area: string) => {
    setLine1((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return area;
      if (trimmed.toLowerCase().includes(area.toLowerCase())) return trimmed;
      return `${trimmed}, ${area}`;
    });
  };

  const handleSave = () => {
    setError(null);
    if (recipientName.trim().length < 2) {
      setError("Enter recipient full name.");
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^\d{6}$/.test(postalCode.trim())) {
      setError("Enter a valid 6-digit PIN code.");
      return;
    }
    if (!city.trim() || !stateName.trim()) {
      setError("Enter city and state.");
      return;
    }
    if (!line1.trim()) {
      setError("Enter street address / shop no.");
      return;
    }
    onAddAddress({
      id: `addr-${Date.now()}`,
      label: label.trim() || "Shop",
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
      isDefault: addresses.length === 0,
    });
    setLine1("");
    setCity("");
    setStateName("");
    setPostalCode("");
    setAreaSuggestions([]);
    setPinStatus(null);
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Saved Addresses</Text>
          <Text style={styles.headerSub}>
            {addresses.length} delivery {addresses.length === 1 ? "location" : "locations"}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {showAdd ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Add New Address</Text>
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Text style={styles.fieldLabel}>Address Type</Text>
              <View style={styles.labelChipsRow}>
                {["Shop", "Branch", "Home", "Office"].map((opt) => (
                  <Pressable
                    key={opt}
                    onPress={() => setLabel(opt)}
                    style={[
                      styles.labelChip,
                      label === opt && styles.labelChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.labelChipText,
                        label === opt && styles.labelChipTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Recipient Name *</Text>
              <TextInput
                value={recipientName}
                onChangeText={setRecipientName}
                placeholder="Enter full name"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Mobile Number *</Text>
              <TextInput
                value={phone}
                onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))}
                placeholder="10-digit mobile number"
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.input}
              />

              <View style={styles.row2}>
                <View style={styles.half}>
                  <Text style={styles.fieldLabel}>PIN Code *</Text>
                  <View style={styles.pinInputWrap}>
                    <TextInput
                      value={postalCode}
                      onChangeText={(t) =>
                        setPostalCode(t.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6-digit PIN"
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[styles.input, { flex: 1 }]}
                    />
                    {pinLoading ? (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.primary}
                        style={styles.pinSpinner}
                      />
                    ) : null}
                  </View>
                </View>
                <View style={styles.half}>
                  <Text style={styles.fieldLabel}>City *</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="City"
                    style={styles.input}
                  />
                </View>
              </View>

              {pinStatus ? (
                <Text style={styles.pinStatusText}>{pinStatus}</Text>
              ) : null}

              <Text style={styles.fieldLabel}>State *</Text>
              <TextInput
                value={stateName}
                onChangeText={setStateName}
                placeholder="State (auto-detected from PIN)"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>House / Shop No., Street, Area *</Text>
              <TextInput
                value={line1}
                onChangeText={setLine1}
                placeholder="Shop No, Building, Street, Landmark"
                style={styles.input}
              />

              {areaSuggestions.length > 0 ? (
                <View style={styles.suggestionsBlock}>
                  <Text style={styles.suggestionHint}>
                    Tap area / locality to add:
                  </Text>
                  <View style={styles.labelChipsRow}>
                    {areaSuggestions.map((area) => (
                      <Pressable
                        key={area}
                        onPress={() => handleApplyAreaSuggestion(area)}
                        style={styles.areaChip}
                      >
                        <Text style={styles.areaChipText}>+ {area}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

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
              <Pressable
                key={addr.id}
                onPress={() => onSelectDefaultAddress?.(addr.id)}
                style={[
                  styles.card,
                  addr.isDefault && styles.cardSelected,
                ]}
              >
                <View style={styles.badgeRow}>
                  <View style={styles.addrLeftMeta}>
                    <FontAwesome5
                      name={addr.isDefault ? "check-circle" : "circle"}
                      solid={addr.isDefault}
                      size={16}
                      color={addr.isDefault ? COLORS.primary : COLORS.onSurfaceVariant}
                    />
                    <Text style={styles.addrLabel}>{addr.label}</Text>
                  </View>
                  <View style={styles.badgeActions}>
                    <View
                      style={[
                        styles.badge,
                        addr.isDefault ? styles.badgeDefault : styles.badgeBranch,
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          addr.isDefault
                            ? styles.badgeDefaultText
                            : styles.badgeBranchText,
                        ]}
                      >
                        {addr.isDefault ? "Deliver Here" : "Set Default"}
                      </Text>
                    </View>
                    {onDeleteAddress ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          onDeleteAddress(addr.id);
                        }}
                        hitSlop={8}
                        accessibilityLabel={`Delete ${addr.label} address`}
                      >
                        <FontAwesome5
                          name="trash-alt"
                          size={13}
                          color={COLORS.error}
                        />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <Text style={styles.recipientText}>
                  {addr.recipientName} · {addr.phone}
                </Text>
                <Text style={styles.addrLine}>
                  {addr.line1}, {addr.city}, {addr.state} - {addr.postalCode}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>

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
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
  },
  labelChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  labelChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  labelChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  labelChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  labelChipTextActive: {
    color: COLORS.onPrimary,
  },
  pinInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  pinSpinner: {
    position: "absolute",
    right: 10,
  },
  pinStatusText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.primary,
  },
  suggestionsBlock: {
    gap: 6,
    marginTop: 2,
  },
  suggestionHint: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  areaChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.primaryContainer,
  },
  areaChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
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
  headerCopy: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 90 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 8,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  errorText: { fontSize: 12, fontWeight: "600", color: COLORS.error },
  input: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.onSurface,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondaryBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.onSurface },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  saveBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.onPrimary },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptySub: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addrLeftMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  badgeActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  addrLabel: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeDefault: { backgroundColor: COLORS.primaryContainer },
  badgeBranch: { backgroundColor: COLORS.surfaceContainerLow },
  badgeText: { fontSize: 10.5, fontWeight: "700" },
  badgeDefaultText: { color: COLORS.onPrimaryContainer },
  badgeBranchText: { color: COLORS.onSurfaceVariant },
  recipientText: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  addrLine: { fontSize: 12.5, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.onPrimary },
});
