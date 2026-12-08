import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomerType } from "../lib/auth";
import { getApiBaseUrl } from "../lib/api";
import { CatalogSortOption, sortCatalogProducts } from "../lib/catalog";
import {
  HomeProductCard,
  filterHomeProducts,
  formatINR,
  getApplicablePrice,
} from "../lib/home";
import { COLORS } from "../theme/colors";

interface CatalogScreenProps {
  customerType: CustomerType;
  accessToken?: string;
  initialCategory?: string;
  onBack: () => void;
  onSelectProduct: (product: HomeProductCard) => void;
  onAddToCart: (product: HomeProductCard) => void;
}

export function CatalogScreen({
  customerType,
  accessToken,
  initialCategory = "All Parts",
  onBack,
  onSelectProduct,
  onAddToCart,
}: CatalogScreenProps) {
  const [products, setProducts] = useState<HomeProductCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<CatalogSortOption>("newest");

  const loadCatalog = async (isRefresh = false) => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`${apiBase}/api/mobile/products`, {
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
      });
      const json = (await res.json()) as {
        products?: HomeProductCard[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to load catalog.");
        return;
      }
      setProducts(json.products ?? []);
    } catch {
      setErrorMessage("Network error while loading catalog.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadCatalog(false);
  }, []);

  const visibleProducts = useMemo(() => {
    const filtered = filterHomeProducts(products, query).filter(
      (p) =>
        category === "All Parts" ||
        p.category.toLowerCase() === category.toLowerCase()
    );
    return sortCatalogProducts(filtered, sortBy, customerType);
  }, [products, query, category, sortBy, customerType]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.backGlyph}>←</Text>
        </Pressable>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search SKU, model, display, battery..."
          placeholderTextColor={COLORS.onSurfaceVariant}
          returnKeyType="search"
          autoCapitalize="none"
          style={styles.searchInput}
        />
      </View>

      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pills}
        >
          {[
            "All Parts",
            ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
          ].map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sortRow}>
          {(
            [
              { key: "newest", label: "Newest" },
              { key: "price_asc", label: "Price ↑" },
              { key: "price_desc", label: "Price ↓" },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.key}
              onPress={() => setSortBy(opt.key)}
              style={[
                styles.sortChip,
                sortBy === opt.key && styles.sortChipActive,
              ]}
            >
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === opt.key && styles.sortChipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCatalog(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading spare parts catalog...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Unable to load catalog</Text>
            <Text style={styles.emptySub}>{errorMessage}</Text>
            <Pressable
              onPress={() => void loadCatalog(false)}
              style={{ marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.primary, borderRadius: 8 }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Retry</Text>
            </Pressable>
          </View>
        ) : visibleProducts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No matching spare parts</Text>
            <Text style={styles.emptySub}>
              Products published in the Admin Panel will appear here with compatibility and pricing filters.
            </Text>
          </View>
        ) : (
          visibleProducts.map((item) => {
            const price = getApplicablePrice(item, customerType);
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectProduct(item)}
                style={styles.card}
              >
                {item.imageUrl &&
                (item.imageUrl.startsWith("http") ||
                  item.imageUrl.startsWith("data:image/")) ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: COLORS.surfaceContainerLow }}
                    resizeMode="cover"
                    accessibilityLabel={item.name}
                  />
                ) : null}
                <View style={styles.cardBody}>
                  <Text style={styles.sku}>{item.sku}</Text>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.compat}>{item.compatibility}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>{formatINR(price)}</Text>
                    <Pressable
                      onPress={() => onAddToCart(item)}
                      style={styles.addBtn}
                    >
                      <Text style={styles.addBtnText}>+ Add</Text>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  pills: { paddingHorizontal: 16, gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurface },
  pillTextActive: { color: COLORS.onPrimary },
  sortRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8 },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  sortChipActive: { backgroundColor: COLORS.primaryContainer },
  sortChipText: { fontSize: 11, fontWeight: "600", color: COLORS.onSurfaceVariant },
  sortChipTextActive: { color: COLORS.onPrimaryContainer, fontWeight: "700" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cardBody: { gap: 4 },
  sku: { fontSize: 11, fontWeight: "700", color: COLORS.primary },
  name: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  compat: { fontSize: 12, color: COLORS.onSurfaceVariant },
  priceRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  price: { fontSize: 16, fontWeight: "800", color: COLORS.onSurface },
  addBtn: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.onPrimaryContainer },
});
