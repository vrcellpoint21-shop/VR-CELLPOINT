import React, { useRef, useState } from "react";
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
import { getBottomBarPadding } from "../lib/safe-area";
import { getApiBaseUrl } from "../lib/api";
import { CustomerType } from "../lib/auth";
import {
  CartItem,
  DeliveryAddress,
  OrderConfirmationSummary,
  calculateCartTotals,
  validateDeliveryAddress,
} from "../lib/cart";
import { formatINR } from "../lib/home";
import { COLORS } from "../theme/colors";

interface CheckoutScreenProps {
  items: CartItem[];
  customerType: CustomerType;
  accessToken?: string;
  initialCouponCode?: string;
  onBack: () => void;
  onOrderPlaced: (summary: OrderConfirmationSummary) => void;
}

const PAYMENT_OPTIONS = [
  { key: "CASHFREE_UPI", label: "Cashfree UPI (GPay / PhonePe)" },
  { key: "CASHFREE_CARD", label: "Cashfree Credit / Debit Card" },
  { key: "CASHFREE_NETBANKING", label: "Cashfree NetBanking" },
] as const;

export function CheckoutScreen({
  items,
  customerType,
  accessToken,
  initialCouponCode,
  onBack,
  onOrderPlaced,
}: CheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  const phoneRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const line1Ref = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const cityRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const stateRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const pinRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const couponRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [couponCode, setCouponCode] = useState(initialCouponCode ?? "");
  const [paymentMethod, setPaymentMethod] = useState<
    "CASHFREE_UPI" | "CASHFREE_CARD" | "CASHFREE_NETBANKING"
  >("CASHFREE_UPI");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totals = calculateCartTotals({ items, customerType });

  const handlePlaceOrder = async () => {
    setErrorMessage(null);
    const address: DeliveryAddress = {
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
    };

    const validation = validateDeliveryAddress(address);
    if (!validation.valid) {
      setErrorMessage(validation.error ?? "Check delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = getApiBaseUrl();
      if (apiBase && accessToken) {
        const res = await fetch(`${apiBase}/api/orders/checkout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            items: items.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
            })),
            shippingAddress: address,
            couponCode: couponCode.trim() || null,
            paymentMethod,
          }),
        });
        const json = (await res.json()) as {
          error?: string;
          orderNumber?: string;
          paymentStatus?: string;
          totals?: typeof totals;
        };
        if (!res.ok || !json.orderNumber) {
          setErrorMessage(json.error ?? "Unable to complete checkout.");
          return;
        }
        onOrderPlaced({
          orderNumber: json.orderNumber,
          paymentStatus: json.paymentStatus ?? "INITIATED",
          paymentMethod,
          itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
          totals: json.totals ?? totals,
          shippingAddress: address,
        });
        return;
      }

      const orderNumber = `VR-${new Date()
        .toISOString()
        .slice(2, 10)
        .replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

      onOrderPlaced({
        orderNumber,
        paymentStatus: "INITIATED",
        paymentMethod,
        itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
        totals,
        shippingAddress: address,
      });
    } catch {
      setErrorMessage("Network error placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Checkout</Text>
          <Text style={styles.headerSub}>Delivery, Tax &amp; Cashfree Payment</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Address</Text>
          <TextInput
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Recipient / Shop Name"
            placeholderTextColor={COLORS.onSurfaceVariant}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            style={styles.input}
          />
          <TextInput
            ref={phoneRef}
            value={phone}
            onChangeText={setPhone}
            placeholder="10-digit Mobile Number"
            placeholderTextColor={COLORS.onSurfaceVariant}
            keyboardType="phone-pad"
            maxLength={10}
            returnKeyType="next"
            onSubmitEditing={() => line1Ref.current?.focus()}
            style={styles.input}
          />
          <TextInput
            ref={line1Ref}
            value={line1}
            onChangeText={setLine1}
            placeholder="Shop No, Building, Street"
            placeholderTextColor={COLORS.onSurfaceVariant}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => cityRef.current?.focus()}
            style={styles.input}
          />
          <View style={styles.row2}>
            <TextInput
              ref={cityRef}
              value={city}
              onChangeText={setCity}
              placeholder="City"
              placeholderTextColor={COLORS.onSurfaceVariant}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => stateRef.current?.focus()}
              style={[styles.input, styles.half]}
            />
            <TextInput
              ref={stateRef}
              value={stateName}
              onChangeText={setStateName}
              placeholder="State"
              placeholderTextColor={COLORS.onSurfaceVariant}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => pinRef.current?.focus()}
              style={[styles.input, styles.half]}
            />
          </View>
          <TextInput
            ref={pinRef}
            value={postalCode}
            onChangeText={setPostalCode}
            placeholder="6-digit PIN Code"
            placeholderTextColor={COLORS.onSurfaceVariant}
            keyboardType="number-pad"
            maxLength={6}
            returnKeyType="next"
            onSubmitEditing={() => couponRef.current?.focus()}
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Coupon Code (Optional)</Text>
          <TextInput
            ref={couponRef}
            value={couponCode}
            onChangeText={(t) => setCouponCode(t.toUpperCase())}
            placeholder="Enter promo code"
            placeholderTextColor={COLORS.onSurfaceVariant}
            autoCapitalize="characters"
            returnKeyType="done"
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Method (Cashfree)</Text>
          {PAYMENT_OPTIONS.map((opt) => {
            const active = paymentMethod === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setPaymentMethod(opt.key)}
                style={[styles.payOption, active && styles.payOptionActive]}
              >
                <Text
                  style={[
                    styles.payOptionText,
                    active && styles.payOptionTextActive,
                  ]}
                >
                  {active ? "● " : "○ "}
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatINR(totals.subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>GST (18%)</Text>
            <Text style={styles.summaryValue}>{formatINR(totals.taxAmount)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping</Text>
            <Text style={styles.summaryValue}>
              {totals.shippingCharge === 0
                ? "FREE"
                : formatINR(totals.shippingCharge)}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Payable Amount</Text>
            <Text style={styles.totalValue}>{formatINR(totals.totalAmount)}</Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={handlePlaceOrder}
          disabled={submitting}
          style={styles.placeBtn}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.onPrimary} />
          ) : (
            <Text style={styles.placeBtnText}>
              Place Order · {formatINR(totals.totalAmount)}
            </Text>
          )}
        </Pressable>
      </View>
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
  backGlyph: { fontSize: 18, color: COLORS.onSurface, fontWeight: "700" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 32 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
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
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  payOption: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  payOptionActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primary,
  },
  payOptionText: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  payOptionTextActive: { color: COLORS.onPrimaryContainer, fontWeight: "700" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryLabel: { fontSize: 13, color: COLORS.onSurfaceVariant },
  summaryValue: { fontSize: 13, fontWeight: "600", color: COLORS.onSurface },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
    marginTop: 4,
  },
  totalLabel: { fontSize: 15, fontWeight: "800", color: COLORS.onSurface },
  totalValue: { fontSize: 16, fontWeight: "800", color: COLORS.primary },
  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  placeBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  placeBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
