import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useRef, useState } from "react";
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
import { getApiBaseUrl } from "../../../shared/api/client";
import { CustomerType } from "../../auth/services/auth";
import { SavedAddress } from "../../catalog/services/catalog";
import {
  CartItem,
  DeliveryAddress,
  OrderConfirmationSummary,
  calculateCartTotals,
  validateDeliveryAddress,
} from "../services/cart";
import { formatINR } from "../../home/services/home";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { refreshMobileAccessToken } from "../../../shared/api/session";
import {
  useKeyboardHeight,
  useKeyboardVisible,
} from "../../../shared/hooks/useKeyboardVisible";
import { COLORS } from "../../../shared/theme/colors";

interface CheckoutScreenProps {
  items: CartItem[];
  customerType: CustomerType;
  accessToken?: string;
  initialCouponCode?: string;
  savedAddresses?: SavedAddress[];
  defaultRecipientName?: string;
  defaultPhone?: string;
  onBack: () => void;
  onOrderPlaced: (summary: OrderConfirmationSummary) => void;
  onSetDefaultAddress?: (addressId: string) => void;
  onSaveNewAddress?: (address: SavedAddress) => void;
  onOpenCoupons?: () => void;
  onAccessTokenRefreshed?: (token: string) => void;
}

const PAYMENT_OPTIONS = [
  {
    key: "CASHFREE_UPI",
    title: "UPI / Instant QR",
    subtitle: "GPay, PhonePe, Paytm, BHIM",
    icon: "qrcode",
  },
  {
    key: "CASHFREE_CARD",
    title: "Credit / Debit Card",
    subtitle: "Visa, Mastercard, RuPay",
    icon: "credit-card",
  },
  {
    key: "CASHFREE_NETBANKING",
    title: "Net Banking / GST Invoice",
    subtitle: "All major Indian banks",
    icon: "university",
  },
  {
    key: "COD",
    title: "Cash on Delivery (COD)",
    subtitle: "Pay cash or UPI on delivery",
    icon: "money-bill-wave",
  },
] as const;

type PaymentMethodKey = (typeof PAYMENT_OPTIONS)[number]["key"];

export function CheckoutScreen({
  items,
  customerType,
  accessToken,
  initialCouponCode,
  savedAddresses = [],
  defaultRecipientName = "",
  defaultPhone = "",
  onBack,
  onOrderPlaced,
  onSetDefaultAddress,
  onSaveNewAddress,
  onOpenCoupons,
  onAccessTokenRefreshed,
}: CheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const keyboardHeight = useKeyboardHeight();

  const phoneRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const line1Ref = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const cityRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const stateRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const pinRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const couponRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const initialDefault =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    initialDefault?.id ?? null
  );
  const [addressLabel, setAddressLabel] = useState(
    initialDefault?.label ?? "Shop"
  );
  const [recipientName, setRecipientName] = useState(
    initialDefault?.recipientName ?? defaultRecipientName
  );
  const [phone, setPhone] = useState(initialDefault?.phone ?? defaultPhone);
  const [line1, setLine1] = useState(initialDefault?.line1 ?? "");
  const [city, setCity] = useState(initialDefault?.city ?? "");
  const [stateName, setStateName] = useState(initialDefault?.state ?? "");
  const [postalCode, setPostalCode] = useState(initialDefault?.postalCode ?? "");
  const [editingAddress, setEditingAddress] = useState(!initialDefault);
  const [showNewAddressForm, setShowNewAddressForm] = useState(
    savedAddresses.length === 0
  );
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  const [couponCode, setCouponCode] = useState(initialCouponCode ?? "");
  const [showCouponInput, setShowCouponInput] = useState(Boolean(initialCouponCode));
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialCouponCode) {
      setCouponCode(initialCouponCode);
      setShowCouponInput(true);
    } else {
      setCouponCode("");
      setCouponDiscount(0);
      setCouponFeedback(null);
    }
  }, [initialCouponCode]);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodKey>("CASHFREE_UPI");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedAddressId && savedAddresses.length > 0 && !line1) {
      const first =
        savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
      if (first) {
        setSelectedAddressId(first.id);
        setAddressLabel(first.label || "Shop");
        setRecipientName(first.recipientName);
        setPhone(first.phone);
        setLine1(first.line1);
        setCity(first.city);
        setStateName(first.state);
        setPostalCode(first.postalCode);
        setEditingAddress(false);
      }
    }
  }, [savedAddresses, selectedAddressId, line1]);

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setAddressLabel(addr.label || "Shop");
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postalCode);
    setEditingAddress(false);
    setShowNewAddressForm(false);
    setErrorMessage(null);
    if (!addr.isDefault) {
      onSetDefaultAddress?.(addr.id);
    }
  };

  useEffect(() => {
    if (!editingAddress || !showNewAddressForm) return;
    const pin = postalCode.trim();
    if (!/^\d{6}$/.test(pin)) return;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    void fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as Array<{
          Status?: string;
          PostOffice?: Array<{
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
        }
      })
      .catch(() => undefined)
      .finally(() => clearTimeout(timeoutId));

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [postalCode, editingAddress, showNewAddressForm]);

  const baseTotals = calculateCartTotals({ items, customerType });
  const totals = calculateCartTotals({
    items,
    customerType,
    discountAmount: couponDiscount,
  });
  const totalItemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponDiscount(0);
      setCouponFeedback(null);
      return;
    }

    const apiBase = getApiBaseUrl();
    if (!apiBase) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(
        `${apiBase}/api/mobile/coupons?code=${encodeURIComponent(
          code
        )}&subtotal=${encodeURIComponent(String(baseTotals.subtotal))}`,
        {
          headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : undefined,
          signal: controller.signal,
        }
      )
        .then(async (res) => {
          const json = (await res.json()) as {
            valid?: boolean;
            discountAmount?: number;
            error?: string;
          };
          if (res.ok && json.valid) {
            setCouponDiscount(json.discountAmount ?? 0);
            setCouponFeedback(
              `Saved ${formatINR(json.discountAmount ?? 0)} with ${code}`
            );
          } else {
            setCouponDiscount(0);
            setCouponFeedback(json.error ?? "Invalid or inapplicable coupon.");
          }
        })
        .catch(() => undefined);
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [couponCode, baseTotals.subtotal, accessToken]);

  const handleConfirmAddressEdit = () => {
    setErrorMessage(null);
    const check = validateDeliveryAddress({
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
    });
    if (!check.valid) {
      setErrorMessage(check.error ?? "Check delivery address.");
      return;
    }
    if (onSaveNewAddress) {
      const newAddr: SavedAddress = {
        id: `addr-${Date.now()}`,
        label: addressLabel.trim() || "Shop",
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        isDefault: saveAsDefault,
      };
      onSaveNewAddress(newAddr);
      setSelectedAddressId(newAddr.id);
    } else {
      setSelectedAddressId(null);
    }
    setShowNewAddressForm(false);
    setEditingAddress(false);
  };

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
      setEditingAddress(true);
      setErrorMessage(validation.error ?? "Check delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = getApiBaseUrl();
      if (apiBase && accessToken) {
        const submitCheckout = (token: string) =>
          fetch(`${apiBase}/api/orders/checkout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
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

        let res = await submitCheckout(accessToken);
        if (res.status === 401) {
          const freshToken = await refreshMobileAccessToken(apiBase);
          if (freshToken) {
            onAccessTokenRefreshed?.(freshToken);
            res = await submitCheckout(freshToken);
          }
        }
        const json = (await res.json()) as {
          error?: string;
          orderId?: string;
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
          itemCount: totalItemCount,
          totals: json.totals ?? totals,
          shippingAddress: address,
          previewImageUrl: items[0]?.product.imageUrl,
          previewTitle: items[0]?.product.name,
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
        itemCount: totalItemCount,
        totals,
        shippingAddress: address,
        previewImageUrl: items[0]?.product.imageUrl,
        previewTitle: items[0]?.product.name,
      });
    } catch {
      setErrorMessage("Network error placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasAddressPreview = Boolean(
    recipientName.trim() && line1.trim() && city.trim() && postalCode.trim()
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Contextual Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={onBack}
              accessibilityLabel="Back to Cart"
              style={styles.backBtn}
            >
              <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
            </Pressable>
            <Text style={styles.headerTitle}>Checkout</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 28 : 104 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Delivery Address */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleWithIcon}>
                <FontAwesome5
                  name="map-marker-alt"
                  size={15}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>Delivery Address</Text>
              </View>
              {hasAddressPreview ? (
                <Pressable
                  onPress={() => setEditingAddress((prev) => !prev)}
                  hitSlop={8}
                >
                  <Text style={styles.changeLink}>
                    {editingAddress ? "Done" : "Change"}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {!editingAddress && hasAddressPreview ? (
              <View style={styles.addressPreviewBox}>
                <View style={styles.addressNameRow}>
                  <Text style={styles.addressRecipient}>{recipientName}</Text>
                  <View style={styles.addressLabelPill}>
                    <Text style={styles.addressLabelPillText}>
                      {addressLabel || "Shop"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.addressLineText}>
                  {line1}, {city}, {stateName} {postalCode}
                </Text>
                <Text style={styles.addressPhoneText}>+91 {phone}</Text>
              </View>
            ) : (
              <View style={styles.addressEditWrap}>
                {savedAddresses.length > 0 ? (
                  <View style={styles.savedAddressCardsList}>
                    {savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <Pressable
                          key={addr.id}
                          onPress={() => applySavedAddress(addr)}
                          style={[
                            styles.savedAddrCard,
                            active && styles.savedAddrCardActive,
                          ]}
                        >
                          <View style={styles.savedAddrHeader}>
                            <View style={styles.savedAddrLeft}>
                              <FontAwesome5
                                name={active ? "check-circle" : "circle"}
                                solid={active}
                                size={15}
                                color={
                                  active
                                    ? COLORS.primary
                                    : COLORS.onSurfaceVariant
                                }
                              />
                              <Text style={styles.savedAddrName}>
                                {addr.recipientName}
                              </Text>
                              <View style={styles.addressLabelPill}>
                                <Text style={styles.addressLabelPillText}>
                                  {addr.label}
                                </Text>
                              </View>
                              {addr.isDefault ? (
                                <View style={styles.defaultBadgePill}>
                                  <Text style={styles.defaultBadgeText}>
                                    DEFAULT
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                          <Text style={styles.savedAddrLine}>
                            {addr.line1}, {addr.city}, {addr.state} -{" "}
                            {addr.postalCode}
                          </Text>
                          <Text style={styles.savedAddrPhone}>
                            +91 {addr.phone}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                {savedAddresses.length > 0 && !showNewAddressForm ? (
                  <Pressable
                    onPress={() => {
                      setRecipientName(defaultRecipientName);
                      setPhone(defaultPhone.replace(/\D/g, "").slice(-10));
                      setLine1("");
                      setCity("");
                      setStateName("");
                      setPostalCode("");
                      setShowNewAddressForm(true);
                    }}
                    style={styles.addNewAddrToggleBtn}
                  >
                    <Text style={styles.addNewAddrToggleText}>
                      + Add New Delivery Address
                    </Text>
                  </Pressable>
                ) : null}

                {(showNewAddressForm || savedAddresses.length === 0) && (
                  <>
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
                      onChangeText={(t) =>
                        setPhone(t.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="10-digit Mobile Number"
                      placeholderTextColor={COLORS.onSurfaceVariant}
                      keyboardType="phone-pad"
                      maxLength={10}
                      returnKeyType="next"
                      onSubmitEditing={() => pinRef.current?.focus()}
                      style={styles.input}
                    />
                    <TextInput
                      ref={pinRef}
                      value={postalCode}
                      onChangeText={(t) =>
                        setPostalCode(t.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6-digit PIN Code (auto-detects City & State)"
                      placeholderTextColor={COLORS.onSurfaceVariant}
                      keyboardType="number-pad"
                      maxLength={6}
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
                        returnKeyType="done"
                        onSubmitEditing={handleConfirmAddressEdit}
                        style={[styles.input, styles.half]}
                      />
                    </View>
                    <Pressable
                      onPress={() => setSaveAsDefault((v) => !v)}
                      style={styles.defaultCheckboxRow}
                    >
                      <FontAwesome5
                        name={saveAsDefault ? "check-square" : "square"}
                        solid={saveAsDefault}
                        size={15}
                        color={
                          saveAsDefault
                            ? COLORS.primary
                            : COLORS.onSurfaceVariant
                        }
                      />
                      <Text style={styles.defaultCheckboxText}>
                        Save &amp; set as default delivery address
                      </Text>
                    </Pressable>
                    {hasAddressPreview ? (
                      <Pressable
                        onPress={handleConfirmAddressEdit}
                        style={styles.useAddressBtn}
                      >
                        <Text style={styles.useAddressBtnText}>
                          Deliver to This Address
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                )}
              </View>
            )}
          </View>

          {/* Delivery Speed */}
          <View style={styles.speedCard}>
            <View style={styles.speedLeft}>
              <FontAwesome5
                name="shipping-fast"
                size={18}
                color={COLORS.primary}
              />
              <View style={styles.flex1}>
                <Text style={styles.speedTitle}>Express Dispatch</Text>
                <Text style={styles.speedSubtitle}>
                  Estimated delivery by Tomorrow, 6 PM
                </Text>
              </View>
            </View>
            <Text style={styles.speedCost}>
              {totals.shippingCharge === 0
                ? "Free"
                : formatINR(totals.shippingCharge)}
            </Text>
          </View>

          {/* Payment Method */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Method</Text>
            <View style={styles.payList}>
              {PAYMENT_OPTIONS.map((opt) => {
                const active = paymentMethod === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setPaymentMethod(opt.key)}
                    style={[styles.payOption, active && styles.payOptionActive]}
                  >
                    <View style={styles.payOptionLeft}>
                      <View
                        style={[
                          styles.radioOuter,
                          active && styles.radioOuterActive,
                        ]}
                      >
                        {active ? <View style={styles.radioInner} /> : null}
                      </View>
                      <View style={styles.flex1}>
                        <Text style={styles.payOptionTitle}>{opt.title}</Text>
                        <Text style={styles.payOptionSub}>{opt.subtitle}</Text>
                      </View>
                    </View>
                    <FontAwesome5
                      name={opt.icon}
                      size={18}
                      color={active ? COLORS.primary : COLORS.onSurfaceVariant}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Coupons & Offers (Flipkart-style) */}
          <Pressable
            onPress={() =>
              onOpenCoupons ? onOpenCoupons() : setShowCouponInput((p) => !p)
            }
            style={styles.couponBannerCard}
          >
            <View style={styles.couponBannerLeft}>
              <View style={styles.couponIconCircle}>
                <FontAwesome5 name="tag" size={14} color={COLORS.primary} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.couponBannerTitle}>
                  {couponCode ? `Applied: ${couponCode}` : "Apply Coupon"}
                </Text>
                <Text style={styles.couponBannerSub}>
                  {couponCode
                    ? "Tap to change or view all available offers"
                    : "Save extra on your spare parts order"}
                </Text>
              </View>
            </View>
            <FontAwesome5
              name="chevron-right"
              size={13}
              color={COLORS.primary}
            />
          </Pressable>

          {/* Order Summary */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>
                Order Summary ({totalItemCount}{" "}
                {totalItemCount === 1 ? "item" : "items"})
              </Text>
              <Pressable
                onPress={() => setShowCouponInput((prev) => !prev)}
                hitSlop={8}
              >
                <Text style={styles.changeLink}>
                  {showCouponInput ? "Hide Code" : "Enter Code"}
                </Text>
              </Pressable>
            </View>

            {showCouponInput ? (
              <View style={{ gap: 6 }}>
                <TextInput
                  ref={couponRef}
                  value={couponCode}
                  onChangeText={(t) => setCouponCode(t.toUpperCase())}
                  placeholder="Enter promo code (e.g. VRCELL500)"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  autoCapitalize="characters"
                  returnKeyType="done"
                  style={styles.input}
                />
                {couponFeedback ? (
                  <Text
                    style={
                      couponDiscount > 0
                        ? styles.couponSuccessText
                        : styles.couponErrorText
                    }
                  >
                    {couponFeedback}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.summaryRows}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Items Total</Text>
                <Text style={styles.summaryValue}>
                  {formatINR(totals.subtotal)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>GST (18%)</Text>
                <Text style={styles.summaryValue}>
                  {formatINR(totals.taxAmount)}
                </Text>
              </View>
              {totals.discountAmount > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Coupon{couponCode ? ` (${couponCode})` : ""}
                  </Text>
                  <Text style={styles.discountValue}>
                    −{formatINR(totals.discountAmount)}
                  </Text>
                </View>
              ) : null}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Amount Payable</Text>
                <Text style={styles.totalValue}>
                  {formatINR(totals.totalAmount)}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Sticky Pay CTA */}
        {!keyboardVisible ? (
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
            ]}
          >
            <Pressable
              onPress={handlePlaceOrder}
              disabled={submitting}
              style={({ pressed }) => [
                styles.placeBtn,
                pressed && styles.placeBtnPressed,
                submitting && styles.placeBtnDisabled,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.onPrimary} />
              ) : (
                <View style={styles.placeBtnInner}>
                  <FontAwesome5
                    name={paymentMethod === "COD" ? "check-circle" : "lock"}
                    size={14}
                    color={COLORS.onPrimary}
                  />
                  <Text style={styles.placeBtnText}>
                    {paymentMethod === "COD"
                      ? `Place COD Order · ${formatINR(totals.totalAmount)}`
                      : `Pay ${formatINR(totals.totalAmount)}`}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  placeBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  couponBannerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  couponBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  couponIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  couponBannerTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  couponBannerSub: {
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
  },
  couponSuccessText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.success,
  },
  couponErrorText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
  },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  headerTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  sslBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sslBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSuccessContainer,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  errorBanner: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: 8,
    padding: 12,
  },
  errorText: {
    color: COLORS.onErrorContainer,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
    shadowColor: "#121C2C",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitleWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pinIcon: { fontSize: 16 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  changeLink: { fontSize: 12, fontWeight: "600", color: COLORS.primary },
  addressPreviewBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  addressNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addressRecipient: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  addressLabelPill: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  addressLabelPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  addressLineText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  addressPhoneText: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  addressEditWrap: { gap: 10 },
  savedAddressCardsList: { gap: 8 },
  savedAddrCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    padding: 12,
    gap: 4,
  },
  savedAddrCardActive: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.primaryContainer,
  },
  savedAddrHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  savedAddrLeft: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  savedAddrName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  defaultBadgePill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  defaultBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: COLORS.onPrimary,
  },
  savedAddrLine: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
    marginLeft: 21,
  },
  savedAddrPhone: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.onSurface,
    marginLeft: 21,
  },
  addNewAddrToggleBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  addNewAddrToggleText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  defaultCheckboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  defaultCheckboxText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  savedChipList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  savedChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  savedChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryContainer,
  },
  savedChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  savedChipTextActive: {
    color: COLORS.onPrimaryContainer,
  },
  input: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  useAddressBtn: {
    height: 40,
    borderRadius: 8,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  useAddressBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  speedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    shadowColor: "#121C2C",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  speedLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  truckIcon: { fontSize: 20 },
  speedTitle: { fontSize: 14, fontWeight: "600", color: COLORS.onSurface },
  speedSubtitle: { fontSize: 12, color: COLORS.onSurfaceVariant },
  speedCost: { fontSize: 12, fontWeight: "600", color: COLORS.success },
  payList: { gap: 8 },
  payOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
  },
  payOptionActive: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  payOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.outline,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
  },
  radioOuterActive: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  payOptionTitle: { fontSize: 14, fontWeight: "600", color: COLORS.onSurface },
  payOptionSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  payOptionIcon: { fontSize: 18, color: COLORS.onSurfaceVariant },
  payOptionIconActive: { color: COLORS.primary },
  summaryRows: { gap: 6, paddingTop: 2 },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 14, color: COLORS.onSurfaceVariant },
  summaryValue: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.onSurface,
    fontVariant: ["tabular-nums"],
  },
  discountValue: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.success,
    fontVariant: ["tabular-nums"],
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 10,
    marginTop: 4,
  },
  totalLabel: { fontSize: 16, fontWeight: "700", color: COLORS.onSurface },
  totalValue: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
    fontVariant: ["tabular-nums"],
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  placeBtn: {
    height: 48,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  placeBtnPressed: { backgroundColor: COLORS.secondary },
  placeBtnDisabled: { opacity: 0.7 },
  placeBtnText: {
    color: COLORS.onPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
});
