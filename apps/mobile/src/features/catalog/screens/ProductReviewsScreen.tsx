import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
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
import { COLORS } from "../../../shared/theme/colors";

interface Review {
  id: string;
  userName: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
}

interface ProductReviewsScreenProps {
  productName: string;
  averageRating: number;
  totalReviews: number;
  reviews: Review[];
  onBack: () => void;
  onSubmitReview?: (rating: number, comment: string) => void;
}

const SAMPLE_REVIEWS: Review[] = [
  {
    id: "1",
    userName: "Rajesh Kumar",
    rating: 5,
    date: "2024-01-15",
    comment: "Excellent quality display. Perfect fit for iPhone 14 Pro. Installation was smooth and touch response is great.",
    verified: true,
  },
  {
    id: "2",
    userName: "Priya Singh",
    rating: 4,
    date: "2024-01-10",
    comment: "Good product overall. Brightness is as expected. Only minor issue was packaging could be better.",
    verified: true,
  },
  {
    id: "3",
    userName: "Amit Patel",
    rating: 5,
    date: "2024-01-08",
    comment: "Top notch quality! Worth every rupee. Colors are vibrant and no dead pixels. Highly recommended for wholesale buyers.",
    verified: false,
  },
];

export function ProductReviewsScreen({
  productName,
  averageRating = 4.5,
  totalReviews,
  reviews = SAMPLE_REVIEWS,
  onBack,
  onSubmitReview,
}: ProductReviewsScreenProps) {
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [userComment, setUserComment] = useState("");

  const handleSubmitReview = () => {
    if (userRating === 0) return;
    onSubmitReview?.(userRating, userComment.trim());
    setUserRating(0);
    setUserComment("");
    setShowWriteReview(false);
  };

  const renderStars = (rating: number, size: number = 16) => {
    return (
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Text
            key={star}
            style={[
              styles.star,
              { fontSize: size },
              star <= rating ? styles.starFilled : styles.starEmpty,
            ]}
          >
            â˜…
          </Text>
        ))}
      </View>
    );
  };

  const renderInteractiveStars = () => {
    return (
      <View style={styles.interactiveStarsRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable key={star} onPress={() => setUserRating(star)} hitSlop={4}>
            <Text
              style={[
                styles.star,
                { fontSize: 32 },
                star <= userRating ? styles.starFilled : styles.starEmpty,
              ]}
            >
              â˜…
            </Text>
          </Pressable>
        ))}
      </View>
    );
  };

  const ratingDistribution = [
    { stars: 5, count: 45 },
    { stars: 4, count: 12 },
    { stars: 3, count: 3 },
    { stars: 2, count: 1 },
    { stars: 1, count: 0 },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Ratings & Reviews</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {productName}
          </Text>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Overall Rating Card */}
        <View style={styles.overallCard}>
          <View style={styles.overallLeft}>
            <Text style={styles.overallRating}>{averageRating.toFixed(1)}</Text>
            {renderStars(Math.round(averageRating), 20)}
            <Text style={styles.overallCount}>{totalReviews} reviews</Text>
          </View>

          <View style={styles.overallRight}>
            {ratingDistribution.map(({ stars, count }) => {
              const percent = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
              return (
                <View key={stars} style={styles.distributionRow}>
                  <Text style={styles.distributionLabel}>{stars}â˜…</Text>
                  <View style={styles.distributionBar}>
                    <View
                      style={[
                        styles.distributionFill,
                        { width: `${percent}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.distributionCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Write Review Section */}
        {!showWriteReview ? (
          <Pressable
            onPress={() => setShowWriteReview(true)}
            style={styles.writeReviewButton}
          >
            <Text style={styles.writeReviewButtonText}>âœ Write a Review</Text>
          </Pressable>
        ) : (
          <View style={styles.writeReviewCard}>
            <Text style={styles.writeReviewTitle}>Rate this product</Text>
            {renderInteractiveStars()}

            <TextInput
              value={userComment}
              onChangeText={setUserComment}
              placeholder="Share your experience with this product (optional)"
              placeholderTextColor={COLORS.onSurfaceVariant}
              style={styles.reviewTextArea}
              multiline
              numberOfLines={4}
              maxLength={500}
              textAlignVertical="top"
            />
            <Text style={styles.characterCount}>{userComment.length}/500</Text>

            <View style={styles.writeReviewActions}>
              <Pressable
                onPress={() => {
                  setShowWriteReview(false);
                  setUserRating(0);
                  setUserComment("");
                }}
                style={styles.cancelReviewButton}
              >
                <Text style={styles.cancelReviewText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmitReview}
                style={[
                  styles.submitReviewButton,
                  userRating === 0 && styles.submitReviewButtonDisabled,
                ]}
                disabled={userRating === 0}
              >
                <Text style={styles.submitReviewText}>Submit Review</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Reviews List */}
        <View style={styles.reviewsSection}>
          <Text style={styles.reviewsSectionTitle}>Customer Reviews</Text>
          {reviews.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.reviewUserInfo}>
                  <Text style={styles.reviewUserName}>{review.userName}</Text>
                  {review.verified && (
                    <View style={styles.verifiedBadge}>
                      <Text style={styles.verifiedText}>âœ“ Verified</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.reviewDate}>{review.date}</Text>
              </View>

              {renderStars(review.rating, 14)}

              <Text style={styles.reviewComment}>{review.comment}</Text>
            </View>
          ))}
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
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  overallCard: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 20,
  },
  overallLeft: {
    alignItems: "center",
    gap: 8,
  },
  overallRating: {
    fontSize: 40,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  overallCount: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  overallRight: {
    flex: 1,
    gap: 6,
  },
  distributionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  distributionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    width: 24,
  },
  distributionBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceContainerHigh,
    overflow: "hidden",
  },
  distributionFill: {
    height: "100%",
    backgroundColor: COLORS.warning,
    borderRadius: 3,
  },
  distributionCount: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
    width: 24,
    textAlign: "right",
  },
  starsRow: {
    flexDirection: "row",
    gap: 2,
  },
  star: {
    color: COLORS.warning,
  },
  starFilled: {
    color: COLORS.warning,
  },
  starEmpty: {
    color: COLORS.outlineVariant,
  },
  writeReviewButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  writeReviewButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  writeReviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 14,
  },
  writeReviewTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  interactiveStarsRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  reviewTextArea: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 14,
    fontSize: 14,
    color: COLORS.onSurface,
    minHeight: 100,
  },
  characterCount: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    textAlign: "right",
  },
  writeReviewActions: {
    flexDirection: "row",
    gap: 10,
  },
  cancelReviewButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cancelReviewText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  submitReviewButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitReviewButtonDisabled: {
    opacity: 0.5,
  },
  submitReviewText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  reviewsSection: {
    gap: 12,
  },
  reviewsSectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 10,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  reviewUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reviewUserName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  verifiedBadge: {
    backgroundColor: COLORS.successContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  reviewDate: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  reviewComment: {
    fontSize: 13,
    color: COLORS.onSurface,
    lineHeight: 19,
  },
});
