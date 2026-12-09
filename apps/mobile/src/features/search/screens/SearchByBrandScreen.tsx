import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { HomeBrand } from "../../home/services/home";
import { COLORS } from "../../../shared/theme/colors";
import { fetchHomePayload, getCachedHomeBrands } from "../../home/screens/HomeScreen";

interface SearchByBrandScreenProps {
  accessToken?: string;
  onSelectBrand: (brandName: string) => void;
  onBack: () => void;
}

export function SearchByBrandScreen({
  accessToken,
  onSelectBrand,
  onBack,
}: SearchByBrandScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [brands, setBrands] = useState<HomeBrand[]>(() => getCachedHomeBrands());
  const [loading, setLoading] = useState(() => getCachedHomeBrands().length === 0);

  useEffect(() => {
    let active = true;
    const cached = getCachedHomeBrands();
    if (cached.length > 0) {
      setBrands(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    void fetchHomePayload(accessToken)
      .then((payload) => {
        if (!active) return;
        if (payload?.brands) {
          setBrands(payload.brands);
        }
      })
      .catch(() => {
        // Keep empty state on error
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  const filteredBrands = brands.filter((brand) =>
    brand.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Go back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Search by Brand</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search brands..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.emptySub}>Loading brands...</Text>
          </View>
        ) : filteredBrands.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No brands found</Text>
            <Text style={styles.emptySub}>
              {brands.length === 0
                ? "Add active mobile brands in the Admin Panel."
                : "Try a different search term"}
            </Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>All Brands</Text>
            <View style={styles.brandsGrid}>
              {filteredBrands.map((brand) => (
                <Pressable
                  key={brand.id}
                  onPress={() => onSelectBrand(brand.name)}
                  style={styles.brandCard}
                >
                  <View style={styles.brandLogoBox}>
                    {brand.logoUrl ? (
                      <Image
                        source={{ uri: brand.logoUrl }}
                        style={styles.brandLogo}
                        resizeMode="contain"
                        accessibilityLabel={`${brand.name} logo`}
                      />
                    ) : (
                      <Text style={styles.brandInitial}>
                        {brand.name.slice(0, 1).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.brandName} numberOfLines={1}>
                    {brand.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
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
  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  clearText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  brandsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  brandCard: {
    width: "31%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 8,
  },
  brandLogoBox: {
    width: "100%",
    height: 56,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
  brandInitial: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.primary,
  },
  brandName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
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
