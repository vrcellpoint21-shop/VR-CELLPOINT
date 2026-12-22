import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MobileUser, getTierLabel } from "../../auth/services/auth";
import { SavedAddress } from "../../catalog/services/catalog";
import { HomeProductCard, formatINR, getApplicablePrice } from "../../home/services/home";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { COLORS } from "../../../shared/theme/colors";

interface ProfileScreenProps {
  user: MobileUser;
  addresses: SavedAddress[];
  gstNumber?: string;
  recentlyViewedItems?: HomeProductCard[];
  onBack: () => void;
  onAddAddress?: (address: SavedAddress) => void;
  onOpenOrders?: () => void;
  onOpenWishlist?: () => void;
  onSelectProduct?: (product: HomeProductCard) => void;
  onOpenB2BStatus: () => void;
  onOpenNotifications?: () => void;
  onOpenQuickOrder?: () => void;
  onOpenCreditLedger?: () => void;
  onOpenSavedAddresses?: () => void;
  onOpenEditProfile?: () => void;
  onOpenHelpSupport?: () => void;
  onOpenPreferences?: () => void;
  onOpenSearch?: () => void;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface MenuRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  isLast?: boolean;
}

function MenuRow({ icon, title, subtitle, onPress, isLast }: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuRow, isLast && styles.menuRowLast]}
    >
      <View style={styles.menuLeft}>
        <View style={styles.menuIconWrap}>
          <FontAwesome5 name={icon} size={15} color={COLORS.primary} />
        </View>
        <View style={styles.menuTextWrap}>
          <Text style={styles.menuTitle}>{title}</Text>
          {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
        </View>
      </View>
      <FontAwesome5
        name="chevron-right"
        size={13}
        color={COLORS.onSurfaceVariant}
        style={styles.chevron}
      />
    </Pressable>
  );
}

export function ProfileScreen({
  user,
  addresses,
  gstNumber,
  recentlyViewedItems = [],
  onBack,
  onOpenOrders,
  onOpenWishlist,
  onSelectProduct,
  onOpenB2BStatus,
  onOpenNotifications,
  onOpenQuickOrder,
  onOpenCreditLedger,
  onOpenSavedAddresses,
  onOpenEditProfile,
  onOpenHelpSupport,
  onOpenPreferences,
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
  const insets = useSafeAreaInsets();
  const tier = getTierLabel(user.customerType);
  const initials = getInitials(user.fullName);
  const isB2B =
    user.customerType === "APPROVED_B2B" ||
    user.customerType === "B2B_APPLICANT";

  const quickGridItems: Array<{
    key: string;
    icon: string;
    label: string;
    onPress: () => void;
  }> = [];
  if (onOpenOrders) {
    quickGridItems.push({
      key: "orders",
      icon: "box-open",
      label: "My Orders",
      onPress: onOpenOrders,
    });
  }
  if (onOpenWishlist) {
    quickGridItems.push({
      key: "wishlist",
      icon: "heart",
      label: "Wishlist",
      onPress: onOpenWishlist,
    });
  }
  if (onOpenCoupons) {
    quickGridItems.push({
      key: "coupons",
      icon: "tags",
      label: "Coupons",
      onPress: onOpenCoupons,
    });
  }
  if (onOpenHelpSupport) {
    quickGridItems.push({
      key: "help",
      icon: "headset",
      label: "Help Center",
      onPress: onOpenHelpSupport,
    });
  }

  const accountSettingsRows: Array<MenuRowProps & { key: string }> = [];
  if (onOpenEditProfile) {
    accountSettingsRows.push({
      key: "edit_profile",
      icon: "user-edit",
      title: "Edit Profile",
      subtitle: "Name, email, mobile & business info",
      onPress: onOpenEditProfile,
    });
  }
  if (onOpenSavedAddresses) {
    accountSettingsRows.push({
      key: "saved_addresses",
      icon: "map-marker-alt",
      title: "Saved Addresses",
      subtitle: `${addresses.length} saved delivery location${
        addresses.length === 1 ? "" : "s"
      }`,
      onPress: onOpenSavedAddresses,
    });
  }
  if (onOpenAccountSettings) {
    accountSettingsRows.push({
      key: "account_settings",
      icon: "shield-alt",
      title: "Account Settings",
      subtitle: "Privacy, preferences & terms",
      onPress: onOpenAccountSettings,
    });
  }

  const b2bRows: Array<MenuRowProps & { key: string }> = [
    {
      key: "b2b_status",
      icon: "store",
      title: isB2B ? "B2B Business Profile & Status" : "Want to B2B? Apply Now",
      subtitle: isB2B
        ? "GSTIN, PAN & wholesale tier status"
        : "Unlock wholesale prices & GST invoicing",
      onPress: onOpenB2BStatus,
    },
  ];
  if (isB2B) {
    if (onOpenQuickOrder) {
      b2bRows.push({
        key: "quick_order",
        icon: "bolt",
        title: "B2B Quick-Order Pad",
        subtitle: "Fast Product ID entry & wholesale cart",
        onPress: onOpenQuickOrder,
      });
    }
    if (onOpenCreditLedger) {
      b2bRows.push({
        key: "credit_ledger",
        icon: "book",
        title: "B2B Credit & Ledger",
        subtitle: "Net-15 credit line & GST input",
        onPress: onOpenCreditLedger,
      });
    }
    if (onOpenBulkQuote) {
      b2bRows.push({
        key: "bulk_quote",
        icon: "clipboard-list",
        title: "Request Bulk Quote",
        subtitle: "Custom tier pricing for 50+ units",
        onPress: onOpenBulkQuote,
      });
    }
    if (onOpenGSTInvoices) {
      b2bRows.push({
        key: "gst_invoices",
        icon: "file-invoice-dollar",
        title: "B2B GST Tax Invoices",
        subtitle: "Download tax-compliant invoices",
        onPress: onOpenGSTInvoices,
      });
    }
    if (onOpenCreditLimitRequest) {
      b2bRows.push({
        key: "credit_limit",
        icon: "wallet",
        title: "Credit Limit Increase",
        subtitle: "Request higher wholesale limit",
        onPress: onOpenCreditLimitRequest,
      });
    }
  }

  const infoRows: Array<MenuRowProps & { key: string }> = [];
  if (onOpenFAQ) {
    infoRows.push({
      key: "faq",
      icon: "question-circle",
      title: "FAQs & Help Guides",
      subtitle: "Shipping, MOQ & warranty answers",
      onPress: onOpenFAQ,
    });
  }
  if (onOpenTerms) {
    infoRows.push({
      key: "terms",
      icon: "file-contract",
      title: "Terms, Privacy & Warranty",
      subtitle: "RMA & service policies",
      onPress: onOpenTerms,
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={onBack}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>My Account</Text>
        </View>
        {onOpenEditProfile ? (
          <Pressable onPress={onOpenEditProfile} hitSlop={8}>
            <Text style={styles.editProfileLink}>Edit Profile</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getBottomBarPadding(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Identity Card */}
        <View style={styles.identityCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.identityBody}>
            <View style={styles.nameRow}>
              <Text style={styles.userName} numberOfLines={1}>
                Hey! {user.fullName}
              </Text>
              {tier.label ? (
                <View style={styles.tierPill}>
                  <Text style={styles.tierPillText}>{tier.label}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.identitySub} numberOfLines={1}>
              {user.businessName ? `${user.businessName} · ` : ""}
              {user.mobileNumber
                ? `+91 ${user.mobileNumber}`
                : user.email || "VR Mall Member"}
            </Text>
            {isB2B && gstNumber ? (
              <Text style={styles.gstLine}>GSTIN: {gstNumber}</Text>
            ) : null}
          </View>
        </View>

        {/* Flipkart-style 2x2 Quick Action Grid */}
        {quickGridItems.length > 0 && (
          <View style={styles.quickGrid}>
            {quickGridItems.map((item) => (
              <Pressable
                key={item.key}
                onPress={item.onPress}
                style={styles.quickGridCard}
              >
                <FontAwesome5
                  name={item.icon}
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.quickGridLabel}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Recently Viewed */}
        {recentlyViewedItems.length > 0 && (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>Recently Viewed</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentRow}
            >
              {recentlyViewedItems.map((item) => {
                const price = getApplicablePrice(item, user.customerType);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onSelectProduct?.(item)}
                    style={styles.recentCard}
                  >
                    <View style={styles.recentImageBox}>
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.recentImage}
                          resizeMode="contain"
                          accessibilityLabel={item.name}
                        />
                      ) : (
                        <FontAwesome5
                          name="microchip"
                          size={22}
                          color={COLORS.onSurfaceVariant}
                        />
                      )}
                    </View>
                    <Text style={styles.recentName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.recentPrice}>{formatINR(price)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Account & Profile Settings */}
        {accountSettingsRows.length > 0 && (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>Account Settings</Text>
            <View style={styles.menuCard}>
              {accountSettingsRows.map((row, idx) => (
                <MenuRow
                  key={row.key}
                  icon={row.icon}
                  title={row.title}
                  subtitle={row.subtitle}
                  onPress={row.onPress}
                  isLast={idx === accountSettingsRows.length - 1}
                />
              ))}
            </View>
          </View>
        )}

        {/* Want to B2B? */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>B2B &amp; Wholesale</Text>
          <View style={styles.menuCard}>
            {b2bRows.map((row, idx) => (
              <MenuRow
                key={row.key}
                icon={row.icon}
                title={row.title}
                subtitle={row.subtitle}
                onPress={row.onPress}
                isLast={idx === b2bRows.length - 1}
              />
            ))}
          </View>
        </View>

        {/* Feedback & Information (FAQs & Terms) */}
        {infoRows.length > 0 && (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>Feedback &amp; Information</Text>
            <View style={styles.menuCard}>
              {infoRows.map((row, idx) => (
                <MenuRow
                  key={row.key}
                  icon={row.icon}
                  title={row.title}
                  subtitle={row.subtitle}
                  onPress={row.onPress}
                  isLast={idx === infoRows.length - 1}
                />
              ))}
            </View>
          </View>
        )}

        {/* About App Version */}
        <View style={styles.aboutVersionCard}>
          <Text style={styles.aboutAppName}>About VR Mall</Text>
          <Text style={styles.aboutAppVersion}>App Version 1.00</Text>
        </View>

        {/* Log Out */}
        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <FontAwesome5
            name="sign-out-alt"
            size={15}
            color={COLORS.onErrorContainer}
          />
          <Text style={styles.logoutBtnText}>Log Out</Text>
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
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  editProfileLink: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 18, fontWeight: "800", color: COLORS.primary },
  identityBody: { flex: 1, gap: 3 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  userName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  tierPill: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.onPrimaryContainer,
  },
  identitySub: { fontSize: 12.5, color: COLORS.onSurfaceVariant },
  gstLine: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 2,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  quickGridCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  quickGridLabel: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onSurface,
    paddingHorizontal: 2,
  },
  recentRow: {
    gap: 10,
  },
  recentCard: {
    width: 118,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 8,
    gap: 5,
  },
  recentImageBox: {
    width: "100%",
    height: 76,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  recentImage: {
    width: "90%",
    height: "90%",
  },
  recentName: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  recentPrice: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.primary,
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  menuRowLast: { borderBottomWidth: 0 },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTextWrap: { flex: 1, gap: 1 },
  menuTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  menuSub: { fontSize: 11.5, color: COLORS.onSurfaceVariant },
  chevron: { marginLeft: 8 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.errorContainer,
    borderRadius: 14,
    paddingVertical: 14,
  },
  aboutVersionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  aboutAppName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  aboutAppVersion: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onErrorContainer,
  },
});
