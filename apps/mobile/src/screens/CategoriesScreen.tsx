import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiBaseUrl } from "../lib/api";
import { COLORS } from "../theme/colors";

export interface CategoryListSubcategory {
  id: string;
  name: string;
  imageUrl?: string | null;
  isCategoryNode: boolean;
}

export interface CategoryListItem {
  id: string;
  name: string;
  imageUrl?: string | null;
  subcategories: CategoryListSubcategory[];
}

interface CategoriesScreenProps {
  onBack: () => void;
  onSelectCategory: (category: { id: string; name: string }) => void;
}

export function CategoriesScreen({
  onBack,
  onSelectCategory,
}: CategoriesScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - 32 - 16) / 3);
  const [categories, setCategories] = useState<CategoryListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCategories = async (
    isRefresh = false,
    signal?: AbortSignal
  ) => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const controller = new AbortController();
    const abortFromParent = () => controller.abort();
    signal?.addEventListener("abort", abortFromParent);
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(`${apiBase}/api/mobile/categories`, {
        signal: controller.signal,
      });
      if (!res.ok) return;
      const json = (await res.json()) as { categories?: CategoryListItem[] };
      if (Array.isArray(json.categories)) {
        setCategories(json.categories);
      }
    } catch {
      // Keep existing categories on transient errors
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", abortFromParent);
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadCategories(false, controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>All Categories</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCategories(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading categories...</Text>
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No categories found</Text>
            <Text style={styles.emptySub}>
              Add active categories in the Admin Panel.
            </Text>
          </View>
        ) : (
          <>
            {/* Uniform Categories Card Grid */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>Categories</Text>
              <View style={styles.cardsGrid}>
                {categories.map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => onSelectCategory({ id: cat.id, name: cat.name })}
                    style={[styles.categoryCard, { width: cardWidth }]}
                  >
                    <View style={styles.categoryImageBox}>
                      {cat.imageUrl ? (
                        <Image
                          source={{ uri: cat.imageUrl }}
                          style={styles.categoryImage}
                          resizeMode="contain"
                          accessibilityLabel={`${cat.name} image`}
                        />
                      ) : (
                        <Text style={styles.categoryInitial}>
                          {cat.name.slice(0, 1).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Separate Subcategories Cards Below */}
            {categories
              .filter((cat) => cat.subcategories.length > 0)
              .map((cat) => (
                <View key={`subs-${cat.id}`} style={styles.sectionBlock}>
                  <Text style={styles.sectionTitle}>
                    {cat.name} Subcategories
                  </Text>
                  <View style={styles.cardsGrid}>
                    {cat.subcategories.map((sub) => (
                      <Pressable
                        key={sub.id}
                        onPress={() =>
                          onSelectCategory({
                            id: sub.isCategoryNode ? sub.id : cat.id,
                            name: sub.name,
                          })
                        }
                        style={[styles.categoryCard, { width: cardWidth }]}
                      >
                        <View style={styles.categoryImageBox}>
                          {sub.imageUrl ? (
                            <Image
                              source={{ uri: sub.imageUrl }}
                              style={styles.categoryImage}
                              resizeMode="contain"
                              accessibilityLabel={`${sub.name} image`}
                            />
                          ) : (
                            <Text style={styles.categoryInitial}>
                              {sub.name.slice(0, 1).toUpperCase()}
                            </Text>
                          )}
                        </View>
                        <Text style={styles.categoryName} numberOfLines={2}>
                          {sub.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
          </>
        )}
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
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.onSurface,
  },
  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryCard: {
    alignItems: "center",
    gap: 6,
  },
  categoryImageBox: {
    width: "100%",
    height: 84,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  categoryImage: {
    width: "100%",
    height: "100%",
  },
  categoryInitial: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.primary,
  },
  categoryName: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
    minHeight: 32,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
});
