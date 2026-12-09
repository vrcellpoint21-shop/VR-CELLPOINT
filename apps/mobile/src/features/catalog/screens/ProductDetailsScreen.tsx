import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useMemo, useState } from "react";
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { CustomerType, canViewWholesalePrice } from "../../auth/services/auth";
import { HomeProductCard, formatINR, getApplicablePrice } from "../../home/services/home";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { openB2BProductWhatsApp } from "../../../shared/utils/whatsapp";
import { COLORS } from "../../../shared/theme/colors";

interface ProductDetailsScreenProps {
  product: HomeProductCard;
  customerType: CustomerType;
  supportPhone?: string;
  businessName?: string;
  isWishlisted: boolean;
  cartCount?: number;
  cartQuantity?: number;
  deliveryLocationLabel?: string;
  suggestedProducts?: HomeProductCard[];
  wishlistedIds?: string[];
  onBack: () => void;
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
  onOpenGallery?: () => void;
  onOpenReviews?: () => void;
  onOpenOffers?: () => void;
  onChangeLocation?: () => void;
  onSelectSuggested?: (product: HomeProductCard) => void;
  onOpenSuggestedAll?: () => void;
  onToggleWishlist: (product: HomeProductCard) => void;
  onAddToCart: (product: HomeProductCard, quantity: number) => void;
  onUpdateCartQty?: (productId: string, nextQty: number) => void;
  onBuyNow?: (product: HomeProductCard, quantity: number) => void;
}

export function ProductDetailsScreen({
  product,
  customerType,
  supportPhone,
  businessName,
  isWishlisted,
  cartCount = 0,
  cartQuantity = 0,
  deliveryLocationLabel = "Select delivery address",
  suggestedProducts = [],
  wishlistedIds = [],
  onBack,
  onOpenSearch,
  onOpenCart,
  onOpenWishlist,
  onOpenGallery,
  onOpenReviews,
  onOpenOffers,
  onChangeLocation,
  onSelectSuggested,
  onOpenSuggestedAll,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onBuyNow,
}: ProductDetailsScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const quantity = 1;
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const price = getApplicablePrice(product, customerType);
  const inStock = product.stockQty > 0;
  const hasMrpDiscount = Boolean(product.mrp && product.mrp > price);
  const discountPct =
    hasMrpDiscount && product.mrp
      ? Math.round(((product.mrp - price) / product.mrp) * 100)
      : 0;

  const galleryImages = useMemo(() => {
    const list = (product.imageUrls ?? []).filter(Boolean);
    if (list.length > 0) return list;
    return product.imageUrl ? [product.imageUrl] : [];
  }, [product.imageUrl, product.imageUrls]);

  const badgeLabel =
    product.badgeText?.trim() || (product.isBestSeller ? "Bestseller" : "");
  const subtitle =
    product.description?.trim() ||
    `${product.qualityGrade ? `${product.qualityGrade} ` : ""}${product.category} for ${product.brand}`;

  const handleImageScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (windowWidth <= 0) return;
    const idx = Math.round(e.nativeEvent.contentOffset.x / windowWidth);
    setActiveImageIndex(Math.max(0, Math.min(idx, Math.max(0, galleryImages.length - 1))));
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${product.name} (${product.sku}) - ${formatINR(price)} on VRShop1`,
      });
    } catch {
      // ignore cancelled share
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top App Bar */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.headerIconBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={17} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {product.name}
        </Text>
        <View style={styles.headerActions}>
          {onOpenSearch ? (
            <Pressable
              onPress={onOpenSearch}
              style={styles.headerIconBtn}
              accessibilityLabel="Search"
            >
              <FontAwesome5 name="search" size={16} color={COLORS.onSurface} />
            </Pressable>
          ) : null}
          {onOpenCart ? (
            <Pressable
              onPress={onOpenCart}
              style={styles.headerIconBtn}
              accessibilityLabel="Open Cart"
            >
              <FontAwesome5 name="shopping-cart" size={16} color={COLORS.onSurface} />
              {cartCount > 0 ? (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartCount > 99 ? "99+" : cartCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          <Pressable
            onPress={onOpenWishlist ?? (() => onToggleWishlist(product))}
            style={styles.headerIconBtn}
            accessibilityLabel="Wishlist"
          >
            <FontAwesome5
              name="heart"
              solid={isWishlisted}
              size={16}
              color={isWishlisted ? COLORS.error : COLORS.onSurface}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Image Carousel */}
        <View style={styles.carouselSection}>
          {galleryImages.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleImageScrollEnd}
            >
              {galleryImages.map((uri, idx) => (
                <Pressable
                  key={`${uri.slice(0, 24)}-${idx}`}
                  onPress={onOpenGallery}
                  style={[styles.slide, { width: windowWidth }]}
                >
                  <Image
                    source={{ uri }}
                    style={styles.productImage}
                    resizeMode="contain"
                  />
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={[styles.slide, { width: windowWidth }]}>
              <FontAwesome5 name="microchip" size={48} color={COLORS.outline} />
              <Text style={styles.fallbackSku}>{product.sku}</Text>
            </View>
          )}

          {/* Top-left Bestseller / Badge Pill */}
          {badgeLabel ? (
            <View style={styles.topLeftBadge}>
              <FontAwesome5 name="star" solid size={10} color="#FACC15" />
              <Text style={styles.topLeftBadgeText}>{badgeLabel}</Text>
            </View>
          ) : null}

          {/* Top-right Floating Heart & Share */}
          <View style={styles.floatingRightActions}>
            <Pressable
              onPress={() => onToggleWishlist(product)}
              style={styles.floatingCircleBtn}
              accessibilityLabel="Toggle Wishlist"
            >
              <FontAwesome5
                name="heart"
                solid={isWishlisted}
                size={16}
                color={isWishlisted ? COLORS.error : COLORS.onSurface}
              />
            </Pressable>
            <Pressable
              onPress={handleShare}
              style={styles.floatingCircleBtn}
              accessibilityLabel="Share Product"
            >
              <FontAwesome5 name="share-alt" size={15} color={COLORS.onSurface} />
            </Pressable>
          </View>

          {/* Pagination Dots */}
          {galleryImages.length > 1 ? (
            <View style={styles.dotsRow}>
              {galleryImages.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    idx === activeImageIndex ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* Product Info & Price */}
        <View style={styles.infoSection}>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>

          <Pressable
            onPress={onOpenReviews}
            disabled={!onOpenReviews}
            style={styles.ratingRow}
          >
            <View style={styles.ratingPill}>
              <Text style={styles.ratingPillText}>
                {`${product.rating || "4.5"} â˜…`}
              </Text>
            </View>
            <Text style={styles.ratingDivider}>|</Text>
            <Text style={styles.reviewsLink}>
              {`${product.reviewCount || "100+"} Ratings & Reviews â€º`}
            </Text>
          </Pressable>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatINR(price)}</Text>
            {hasMrpDiscount && product.mrp ? (
              <>
                <Text style={styles.mrpText}>{formatINR(product.mrp)}</Text>
                {discountPct > 0 ? (
                  <Text style={styles.discountText}>{`${discountPct}% off`}</Text>
                ) : null}
              </>
            ) : null}
          </View>
          <Text style={styles.taxNote}>Inclusive of all taxes</Text>

          {/* Save extra with offers */}
          <Pressable onPress={onOpenOffers} style={styles.offerBanner}>
            <View style={styles.offerIconBox}>
              <FontAwesome5 name="tag" size={14} color="#15803D" />
            </View>
            <View style={styles.offerTextCol}>
              <Text style={styles.offerTitle}>Save extra with offers</Text>
              <Text style={styles.offerSub} numberOfLines={1}>
                {product.offerText || "Bank offers, Cashback & more"}
              </Text>
            </View>
            <FontAwesome5 name="chevron-right" size={12} color="#15803D" />
          </Pressable>

          {/* B2B Only: Direct WhatsApp Enquiry to Admin */}
          {canViewWholesalePrice(customerType) ? (
            <Pressable
              onPress={() =>
                void openB2BProductWhatsApp({
                  product,
                  customerType,
                  supportPhone,
                  businessName,
                })
              }
              style={styles.whatsappBanner}
            >
              <View style={styles.whatsappIconBox}>
                <FontAwesome5 name="whatsapp" size={16} color="#FFFFFF" />
              </View>
              <View style={styles.offerTextCol}>
                <Text style={styles.whatsappTitle}>Ask Admin on WhatsApp</Text>
                <Text style={styles.whatsappSub} numberOfLines={1}>
                  Clarify bulk stock, GST or part specs before buying
                </Text>
              </View>
              <FontAwesome5 name="chevron-right" size={12} color="#15803D" />
            </Pressable>
          ) : null}
        </View>

        {/* Key Highlights */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Key Highlights</Text>
          <View style={styles.highlightsGrid}>
            <View style={styles.highlightItem}>
              <View style={styles.highlightIconCircle}>
                <FontAwesome5 name="layer-group" size={14} color={COLORS.primary} />
              </View>
              <View style={styles.highlightTextCol}>
                <Text style={styles.highlightLabel}>Type</Text>
                <Text style={styles.highlightValue} numberOfLines={2}>
                  {product.qualityGrade || product.category}
                </Text>
              </View>
            </View>

            <View style={styles.highlightDivider} />

            <View style={styles.highlightItem}>
              <View style={styles.highlightIconCircle}>
                <FontAwesome5 name="cog" size={14} color={COLORS.primary} />
              </View>
              <View style={styles.highlightTextCol}>
                <Text style={styles.highlightLabel}>Brand</Text>
                <Text style={styles.highlightValue} numberOfLines={2}>
                  {product.brand}
                </Text>
              </View>
            </View>
          </View>

          {product.warrantyText || product.sku ? (
            <View style={[styles.highlightsGrid, styles.highlightsSecondRow]}>
              <View style={styles.highlightItem}>
                <View style={styles.highlightIconCircle}>
                  <FontAwesome5 name="shield-alt" size={14} color={COLORS.primary} />
                </View>
                <View style={styles.highlightTextCol}>
                  <Text style={styles.highlightLabel}>Warranty</Text>
                  <Text style={styles.highlightValue} numberOfLines={2}>
                    {product.warrantyText || "7-Day Replacement"}
                  </Text>
                </View>
              </View>

              <View style={styles.highlightDivider} />

              <View style={styles.highlightItem}>
                <View style={styles.highlightIconCircle}>
                  <FontAwesome5 name="barcode" size={14} color={COLORS.primary} />
                </View>
                <View style={styles.highlightTextCol}>
                  <Text style={styles.highlightLabel}>SKU</Text>
                  <Text style={styles.highlightValue} numberOfLines={1}>
                    {product.sku}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>

        {/* Delivery & Quantity */}
        <View style={styles.sectionCard}>
          <View style={styles.deliveryRow}>
            <View style={styles.deliveryLeft}>
              <FontAwesome5 name="map-marker-alt" size={14} color={COLORS.primary} />
              <Text style={styles.deliveryLabel} numberOfLines={1}>
                {`Deliver to ${deliveryLocationLabel}`}
              </Text>
            </View>
            {onChangeLocation ? (
              <Pressable onPress={onChangeLocation} hitSlop={8}>
                <Text style={styles.changeLink}>Change</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.deliverySubRow}>
            <FontAwesome5 name="truck" size={13} color={COLORS.onSurfaceVariant} />
            <Text style={styles.deliveryEta}>
              {product.deliveryText || "Fast Dispatch"}
            </Text>
            <Text style={styles.deliveryPipe}>|</Text>
            <Text style={styles.deliveryFree}>
              {price * quantity >= 1999 ? "Free" : "â‚¹79 Shipping"}
            </Text>
          </View>
        </View>

        {/* Suggested Products */}
        {suggestedProducts.length > 0 ? (
          <View style={styles.suggestedSection}>
            <View style={styles.suggestedHeader}>
              <Text style={styles.sectionHeading}>Suggested Products</Text>
              {onOpenSuggestedAll ? (
                <Pressable onPress={onOpenSuggestedAll}>
                  <Text style={styles.viewAllLink}>View all â€º</Text>
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestedList}
            >
              {suggestedProducts.map((item) => {
                const itemPrice = getApplicablePrice(item, customerType);
                const itemWishlisted = wishlistedIds.includes(item.id);
                const itemDiscount =
                  item.mrp && item.mrp > itemPrice
                    ? Math.round(((item.mrp - itemPrice) / item.mrp) * 100)
                    : 0;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onSelectSuggested?.(item)}
                    style={styles.suggestedCard}
                  >
                    <View style={styles.suggestedImgWrap}>
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.suggestedImg}
                          resizeMode="contain"
                        />
                      ) : (
                        <FontAwesome5 name="microchip" size={28} color={COLORS.outline} />
                      )}
                      <Pressable
                        onPress={() => onToggleWishlist(item)}
                        style={styles.suggestedHeart}
                        hitSlop={6}
                      >
                        <FontAwesome5
                          name="heart"
                          solid={itemWishlisted}
                          size={13}
                          color={itemWishlisted ? COLORS.error : COLORS.onSurfaceVariant}
                        />
                      </Pressable>
                    </View>
                    <Text style={styles.suggestedName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <View style={styles.suggestedRatingRow}>
                      <View style={styles.suggestedRatingPill}>
                        <Text style={styles.suggestedRatingText}>
                          {`${item.rating || "4.4"} â˜…`}
                        </Text>
                      </View>
                      <Text style={styles.suggestedReviewCount}>
                        {`(${item.reviewCount || "120"})`}
                      </Text>
                    </View>
                    <View style={styles.suggestedPriceRow}>
                      <Text style={styles.suggestedPrice}>{formatINR(itemPrice)}</Text>
                      {item.mrp && item.mrp > itemPrice ? (
                        <Text style={styles.suggestedMrp}>{formatINR(item.mrp)}</Text>
                      ) : null}
                      {itemDiscount > 0 ? (
                        <Text style={styles.suggestedOff}>{`${itemDiscount}% off`}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        {cartQuantity > 0 && onUpdateCartQty ? (
          <View style={styles.inCartStrip}>
            <Text style={styles.inCartLabel}>In Cart</Text>
            <View style={styles.inCartStepper}>
              <Pressable
                onPress={() => onUpdateCartQty(product.id, cartQuantity - 1)}
                style={styles.inCartStepBtn}
                accessibilityLabel="Decrease cart quantity"
              >
                <Text style={styles.inCartStepGlyph}>âˆ’</Text>
              </Pressable>
              <Text style={styles.inCartStepVal}>{cartQuantity}</Text>
              <Pressable
                onPress={() =>
                  onUpdateCartQty(
                    product.id,
                    inStock ? Math.min(product.stockQty, cartQuantity + 1) : cartQuantity + 1
                  )
                }
                style={styles.inCartStepBtn}
                accessibilityLabel="Increase cart quantity"
              >
                <Text style={styles.inCartStepGlyph}>+</Text>
              </Pressable>
            </View>
            {onOpenCart ? (
              <Pressable onPress={onOpenCart} hitSlop={8}>
                <Text style={styles.inCartViewLink}>View Cart â€º</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.bottomBtnRow}>
          <Pressable
            onPress={() =>
              cartQuantity > 0 && onOpenCart
                ? onOpenCart()
                : onAddToCart(product, quantity)
            }
            disabled={!inStock}
            style={[
              styles.addCartBtn,
              cartQuantity > 0 && styles.goCartBtn,
              !inStock && styles.btnDisabled,
            ]}
          >
            <FontAwesome5
              name={cartQuantity > 0 ? "shopping-bag" : "shopping-cart"}
              size={15}
              color={
                !inStock
                  ? COLORS.onSurfaceVariant
                  : cartQuantity > 0
                  ? "#FFFFFF"
                  : COLORS.primary
              }
            />
            <Text
              style={[
                styles.addCartText,
                cartQuantity > 0 && styles.goCartText,
                !inStock && styles.btnTextDisabled,
              ]}
            >
              {!inStock
                ? "Out of Stock"
                : cartQuantity > 0
                ? `Go to Cart (${cartQuantity})`
                : "Add to Cart"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              onBuyNow ? onBuyNow(product, quantity) : onAddToCart(product, quantity)
            }
            disabled={!inStock}
            style={[styles.buyNowBtn, !inStock && styles.btnDisabled]}
          >
            <FontAwesome5
              name="bolt"
              size={15}
              color={inStock ? "#0F172A" : COLORS.onSurfaceVariant}
            />
            <Text style={[styles.buyNowText, !inStock && styles.btnTextDisabled]}>
              Buy Now
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F1F5F9" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 18, gap: 8 },
  carouselSection: {
    backgroundColor: COLORS.surface,
    paddingTop: 10,
    paddingBottom: 14,
    position: "relative",
  },
  slide: {
    height: 250,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  fallbackSku: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onSurfaceVariant,
  },
  topLeftBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  topLeftBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  floatingRightActions: {
    position: "absolute",
    top: 12,
    right: 12,
    gap: 10,
  },
  floatingCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 14,
    backgroundColor: COLORS.primary,
  },
  dotInactive: {
    width: 6,
    backgroundColor: "#CBD5E1",
  },
  infoSection: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  ratingPill: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  ratingPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  ratingDivider: {
    color: COLORS.outlineVariant,
    fontSize: 14,
  },
  reviewsLink: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginTop: 4,
  },
  price: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  mrpText: {
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    textDecorationLine: "line-through",
  },
  discountText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#16A34A",
  },
  taxNote: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  offerBanner: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  offerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  offerTextCol: { flex: 1 },
  offerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  offerSub: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  whatsappBanner: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  whatsappIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
  },
  whatsappTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#14532D",
  },
  whatsappSub: {
    fontSize: 11,
    color: "#166534",
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  highlightsGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  highlightsSecondRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  highlightItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  highlightDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.outlineVariant,
    marginHorizontal: 10,
  },
  highlightIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  highlightTextCol: { flex: 1 },
  highlightLabel: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  highlightValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  deliveryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  deliveryLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deliveryLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  changeLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  deliverySubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  deliveryEta: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  deliveryPipe: {
    color: COLORS.outlineVariant,
  },
  deliveryFree: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16A34A",
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  quantityLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  stockMini: {
    fontSize: 12,
    fontWeight: "600",
  },
  stockMiniIn: { color: "#16A34A" },
  stockMiniOut: { color: COLORS.error },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  stepperBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  stepperGlyph: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
  },
  stepperVal: {
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  suggestedSection: {
    backgroundColor: COLORS.surface,
    paddingVertical: 14,
    gap: 12,
  },
  suggestedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  suggestedList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  suggestedCard: {
    width: 152,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surface,
    padding: 8,
    gap: 6,
  },
  suggestedImgWrap: {
    height: 112,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    padding: 6,
  },
  suggestedImg: {
    width: "100%",
    height: "100%",
  },
  suggestedHeart: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestedName: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
    lineHeight: 16,
    minHeight: 32,
  },
  suggestedRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  suggestedRatingPill: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  suggestedRatingText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  suggestedReviewCount: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  suggestedPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
  },
  suggestedPrice: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  suggestedMrp: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textDecorationLine: "line-through",
  },
  suggestedOff: {
    fontSize: 11,
    fontWeight: "700",
    color: "#16A34A",
  },
  bottomBar: {
    gap: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  inCartStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  inCartLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  inCartStepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 2,
  },
  inCartStepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  inCartStepGlyph: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  inCartStepVal: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    minWidth: 20,
    textAlign: "center",
  },
  inCartViewLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  bottomBtnRow: {
    flexDirection: "row",
    gap: 10,
  },
  addCartBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  goCartBtn: {
    backgroundColor: COLORS.primary,
  },
  addCartText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  goCartText: {
    color: "#FFFFFF",
  },
  buyNowBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#FACC15",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buyNowText: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "800",
  },
  btnDisabled: {
    backgroundColor: COLORS.surfaceContainerHigh,
    borderColor: COLORS.outlineVariant,
  },
  btnTextDisabled: {
    color: COLORS.onSurfaceVariant,
  },
});
