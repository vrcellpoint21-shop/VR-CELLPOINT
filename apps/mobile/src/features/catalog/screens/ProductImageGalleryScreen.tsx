import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  isDefault?: boolean;
}

interface ProductImageGalleryScreenProps {
  images: ProductImage[];
  initialIndex?: number;
  productName: string;
  onBack: () => void;
  onShare?: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export function ProductImageGalleryScreen({
  images,
  initialIndex = 0,
  productName,
  onBack,
  onShare,
}: ProductImageGalleryScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const renderImage = ({ item, index }: { item: ProductImage; index: number }) => (
    <View style={styles.imageContainer}>
      <View style={styles.imagePlaceholder}>
        <Text style={styles.imagePlaceholderText}>ðŸ“·</Text>
        <Text style={styles.imageLabel}>
          {item.alt || `Image ${index + 1}`}
        </Text>
      </View>
    </View>
  );

  const renderThumbnail = ({ item, index }: { item: ProductImage; index: number }) => (
    <Pressable
      onPress={() => setCurrentIndex(index)}
      style={[
        styles.thumbnail,
        currentIndex === index && styles.thumbnailActive,
      ]}
    >
      <View
        style={[
          styles.thumbnailPlaceholder,
          currentIndex === index && styles.thumbnailPlaceholderActive,
        ]}
      >
        <Text style={styles.thumbnailIcon}>ðŸ–¼ï¸</Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {productName}
          </Text>
          <Text style={styles.headerSubtitle}>
            {currentIndex + 1} of {images.length}
          </Text>
        </View>
        {onShare && (
          <Pressable onPress={onShare} style={styles.shareBtn}>
            <Text style={styles.shareIcon}>â†—</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.galleryContainer}>
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={images}
          renderItem={renderImage}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(
              event.nativeEvent.contentOffset.x / SCREEN_WIDTH
            );
            setCurrentIndex(index);
          }}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
        />
      </View>

      <View style={styles.thumbnailsContainer}>
        <FlatList
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          data={images}
          renderItem={renderThumbnail}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnailsList}
        />
      </View>

      <View style={styles.footer}>
        <Pressable style={styles.actionBtn}>
          <Text style={styles.actionIcon}>ðŸ”</Text>
          <Text style={styles.actionText}>Zoom</Text>
        </Pressable>
        {onShare && (
          <Pressable style={styles.actionBtn} onPress={onShare}>
            <Text style={styles.actionIcon}>ðŸ“¤</Text>
            <Text style={styles.actionText}>Share</Text>
          </Pressable>
        )}
        <Pressable style={styles.actionBtn}>
          <Text style={styles.actionIcon}>ðŸ’¾</Text>
          <Text style={styles.actionText}>Download</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.onSurface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: {
    fontSize: 20,
    color: COLORS.white,
  },
  headerCenter: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.7)",
  },
  shareBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  shareIcon: {
    fontSize: 18,
    color: COLORS.white,
  },
  galleryContainer: {
    flex: 1,
    backgroundColor: COLORS.onSurface,
  },
  imageContainer: {
    width: SCREEN_WIDTH,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  imagePlaceholder: {
    width: SCREEN_WIDTH - 32,
    aspectRatio: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  imagePlaceholderText: {
    fontSize: 72,
  },
  imageLabel: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  thumbnailsContainer: {
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    paddingVertical: 12,
  },
  thumbnailsList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  thumbnail: {
    padding: 2,
    borderRadius: 10,
  },
  thumbnailActive: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  thumbnailPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbnailPlaceholderActive: {
    borderColor: COLORS.white,
  },
  thumbnailIcon: {
    fontSize: 24,
  },
  footer: {
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionIcon: {
    fontSize: 18,
  },
  actionText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.white,
  },
});
