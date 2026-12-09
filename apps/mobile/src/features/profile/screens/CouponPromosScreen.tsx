import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";

interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue?: number;
  maxDiscount?: number;
  expiresAt: string;
}

interface CouponPromosScreenProps {
  cartTotal: number;
  accessToken?: string;
  appliedCouponCode?: string;
  onBack: () => void;
  onApplyCoupon: (code: string, discountAmount?: number) => void;
  onRemoveCoupon?: () => void;
}

export function CouponPromosScreen({
  cartTotal,
  accessToken,
  appliedCouponCode,
  onBack,
  onApplyCoupon,
  onRemoveCoupon,
}: CouponPromosScreenProps) {
  const [couponInput, setCouponInput] = useState("");
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    setLoading(true);

    void fetch(`${apiBase}/api/mobile/coupons`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { coupons?: Coupon[] };
        if (Array.isArray(json.coupons)) {
          setCoupons(json.coupons);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [accessToken]);

  const handleApplyCoupon = async (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setErrorMessage("Please enter a coupon code");
      return;
    }
    setErrorMessage("");
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      onApplyCoupon(trimmed);
      return;
    }

    setValidating(true);
    try {
      const res = await fetch(
        `${apiBase}/api/mobile/coupons?code=${encodeURIComponent(
          trimmed
        )}&subtotal=${encodeURIComponent(String(cartTotal))}`,
        {
          headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : undefined,
        }
      );
      const json = (await res.json()) as {
        valid?: boolean;
        discountAmount?: number;
        error?: string;
      };
      if (!res.ok || !json.valid) {
        setErrorMessage(json.error ?? "Invalid or inapplicable coupon code.");
        return;
      }
      onApplyCoupon(trimmed, json.discountAmount ?? 0);
    } catch {
      setErrorMessage("Unable to verify coupon right now.");
    } finally {
      setValidating(false);
    }
  };

  const formatINR = (amount: number) => `â‚¹${amount.toLocaleString("en-IN")}`;

  const getDiscountText = (coupon: Coupon) => {
    if (coupon.discountType === "percentage") {
      return `${coupon.discountValue}% OFF`;
    }
    return `â‚¹${coupon.discountValue} OFF`;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Apply Coupon</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cart Total */}
        <View style={styles.cartTotalCard}>
          <Text style={styles.cartTotalLabel}>Cart Total</Text>
          <Text style={styles.cartTotalValue}>{formatINR(cartTotal)}</Text>
        </View>

        {/* Apply Coupon Input */}
        <View style={styles.inputSection}>
          <Text style={styles.sectionTitle}>Enter Coupon Code</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={couponInput}
              onChangeText={(text) => {
                setCouponInput(text.toUpperCase());
                setErrorMessage("");
              }}
              placeholder="e.g., SAVE10"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.input}
              autoCapitalize="characters"
            />
            <Pressable
              onPress={() => void handleApplyCoupon(couponInput)}
              disabled={validating}
              style={styles.applyButton}
            >
              <Text style={styles.applyButtonText}>
                {validating ? "..." : "Apply"}
              </Text>
            </Pressable>
          </View>
          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}
        </View>

        {/* Applied Coupon */}
        {appliedCouponCode && (
          <View style={styles.appliedCouponCard}>
            <View style={styles.appliedCouponContent}>
              <Text style={styles.appliedCouponIcon}>âœ“</Text>
              <View style={styles.appliedCouponInfo}>
                <Text style={styles.appliedCouponCode}>{appliedCouponCode}</Text>
                <Text style={styles.appliedCouponText}>Coupon applied successfully</Text>
              </View>
            </View>
            <Pressable onPress={onRemoveCoupon} hitSlop={8}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          </View>
        )}

        {/* Available Coupons */}
        <View style={styles.couponsSection}>
          <Text style={styles.sectionTitle}>Available Coupons</Text>
          {loading ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : coupons.length === 0 ? (
            <Text style={styles.couponDescription}>
              No active coupons available right now.
            </Text>
          ) : (
            coupons.map((coupon) => {
              const isApplicable =
                !coupon.minOrderValue || cartTotal >= coupon.minOrderValue;
              const isApplied = appliedCouponCode === coupon.code;
              return (
                <View
                  key={coupon.id}
                  style={[
                    styles.couponCard,
                    !isApplicable && styles.couponCardDisabled,
                    isApplied && styles.couponCardApplied,
                  ]}
                >
                  <View style={styles.couponHeader}>
                    <View
                      style={[
                        styles.discountBadge,
                        !isApplicable && styles.discountBadgeDisabled,
                      ]}
                    >
                      <Text style={styles.discountBadgeText}>
                        {getDiscountText(coupon)}
                      </Text>
                    </View>
                    {isApplied && (
                      <View style={styles.appliedBadge}>
                        <Text style={styles.appliedBadgeText}>APPLIED</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.couponTitle}>{coupon.title}</Text>
                  <Text style={styles.couponDescription}>{coupon.description}</Text>

                  <View style={styles.couponDetails}>
                    {coupon.minOrderValue ? (
                      <Text style={styles.couponDetailText}>
                        â€¢ Min order: {formatINR(coupon.minOrderValue)}
                      </Text>
                    ) : null}
                    {coupon.maxDiscount ? (
                      <Text style={styles.couponDetailText}>
                        â€¢ Max discount: {formatINR(coupon.maxDiscount)}
                      </Text>
                    ) : null}
                    <Text style={styles.couponDetailText}>
                      â€¢ Valid till {coupon.expiresAt}
                    </Text>
                  </View>

                  <View style={styles.couponFooter}>
                    <View style={styles.couponCodeBox}>
                      <Text style={styles.couponCode}>{coupon.code}</Text>
                    </View>
                    {isApplicable && !isApplied ? (
                      <Pressable
                        onPress={() => void handleApplyCoupon(coupon.code)}
                        style={styles.applySmallButton}
                      >
                        <Text style={styles.applySmallButtonText}>Apply</Text>
                      </Pressable>
                    ) : !isApplicable ? (
                      <View style={styles.notApplicableButton}>
                        <Text style={styles.notApplicableText}>
                          {coupon.minOrderValue
                            ? `Min ${formatINR(coupon.minOrderValue)}`
                            : "Not Applicable"}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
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
    gap: 20,
  },
  cartTotalCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cartTotalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimaryContainer,
  },
  cartTotalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onPrimaryContainer,
  },
  inputSection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: "500",
  },
  appliedCouponCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.successContainer,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  appliedCouponContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  appliedCouponIcon: {
    fontSize: 24,
    color: COLORS.success,
  },
  appliedCouponInfo: {
    flex: 1,
  },
  appliedCouponCode: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  appliedCouponText: {
    fontSize: 12,
    color: COLORS.onSuccessContainer,
  },
  removeText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.error,
  },
  couponsSection: {
    gap: 12,
  },
  couponCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  couponCardDisabled: {
    opacity: 0.6,
  },
  couponCardApplied: {
    borderColor: COLORS.success,
    borderWidth: 2,
  },
  couponHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  discountBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  discountBadgeDisabled: {
    backgroundColor: COLORS.outlineVariant,
  },
  discountBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.onPrimary,
  },
  appliedBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  appliedBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.onSuccessContainer,
  },
  couponTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  couponDescription: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  couponDetails: {
    gap: 2,
  },
  couponDetailText: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  couponFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  couponCodeBox: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderStyle: "dashed",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  couponCode: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primary,
  },
  applySmallButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
  },
  applySmallButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  notApplicableButton: {
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  notApplicableText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
});
