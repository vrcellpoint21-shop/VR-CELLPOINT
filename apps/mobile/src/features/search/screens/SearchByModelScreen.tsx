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
import { getApiBaseUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";

interface PhoneModel {
  id: string;
  brand: string;
  brandLogoUrl?: string | null;
  model: string;
  partsAvailable: number;
}

interface SearchByModelScreenProps {
  initialBrand?: string;
  onSelectModel: (brand: string, model: string) => void;
  onViewBrandProducts?: (brand: string) => void;
  onBack: () => void;
}

export function SearchByModelScreen({
  initialBrand,
  onSelectModel,
  onViewBrandProducts,
  onBack,
}: SearchByModelScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(initialBrand ?? null);

  useEffect(() => {
    setSelectedBrand(initialBrand ?? null);
  }, [initialBrand]);
  const [models, setModels] = useState<PhoneModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiBase = getApiBaseUrl();
    if (!apiBase) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    setLoading(true);

    void fetch(`${apiBase}/api/mobile/models`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { models?: PhoneModel[] };
        if (Array.isArray(json.models)) {
          setModels(json.models);
        }
      })
      .catch(() => {
        // Keep empty list on error
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const brands = Array.from(new Set(models.map((m) => m.brand)));

  const filteredModels = models.filter((model) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      model.model.toLowerCase().includes(q) ||
      model.brand.toLowerCase().includes(q);

    const matchesBrand =
      !selectedBrand ||
      model.brand.trim().toLowerCase() === selectedBrand.trim().toLowerCase();

    return matchesSearch && matchesBrand;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Go back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Search by Model</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search phone model or code..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Brand Filter Pills */}
        {brands.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsRow}
          >
            <Pressable
              onPress={() => setSelectedBrand(null)}
              style={[styles.brandPill, !selectedBrand && styles.brandPillActive]}
            >
              <Text
                style={[styles.brandPillText, !selectedBrand && styles.brandPillTextActive]}
              >
                All
              </Text>
            </Pressable>
            {brands.map((brand) => {
              const active =
                selectedBrand?.trim().toLowerCase() === brand.trim().toLowerCase();
              return (
                <Pressable
                  key={brand}
                  onPress={() => setSelectedBrand(active ? null : brand)}
                  style={[
                    styles.brandPill,
                    active && styles.brandPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.brandPillText,
                      active && styles.brandPillTextActive,
                    ]}
                  >
                    {brand}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        {selectedBrand && onViewBrandProducts ? (
          <Pressable
            onPress={() => onViewBrandProducts(selectedBrand)}
            style={{
              marginTop: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: COLORS.secondaryContainer,
              borderWidth: 1,
              borderColor: COLORS.primaryContainer,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: COLORS.primary }}>
              Browse all {selectedBrand} parts
            </Text>
            <FontAwesome5 name="arrow-right" size={11} color={COLORS.primary} />
          </Pressable>
        ) : null}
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
            <Text style={styles.emptySub}>Loading models...</Text>
          </View>
        ) : filteredModels.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No models found</Text>
            <Text style={styles.emptySub}>
              {models.length === 0
                ? "Add active mobile models in the Admin Panel."
                : "Try a different search term or brand"}
            </Text>
          </View>
        ) : (
          <View style={styles.modelsList}>
            {filteredModels.map((model) => (
              <Pressable
                key={model.id}
                onPress={() => onSelectModel(model.brand, model.model)}
                style={styles.modelCard}
              >
                <View style={styles.brandLogoBox}>
                  {model.brandLogoUrl ? (
                    <Image
                      source={{ uri: model.brandLogoUrl }}
                      style={styles.brandLogo}
                      resizeMode="contain"
                      accessibilityLabel={`${model.brand} logo`}
                    />
                  ) : (
                    <Text style={styles.brandInitial}>
                      {model.brand.slice(0, 1).toUpperCase()}
                    </Text>
                  )}
                </View>

                <View style={styles.modelContent}>
                  <Text style={styles.modelBrand}>{model.brand}</Text>
                  <Text style={styles.modelName}>{model.model}</Text>
                </View>

                <Text style={styles.arrowIcon}>⬺</Text>
              </Pressable>
            ))}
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
    gap: 10,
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
  brandsRow: {
    gap: 8,
  },
  brandPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  brandPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  brandPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  brandPillTextActive: {
    color: COLORS.onPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  modelsList: {
    gap: 10,
  },
  modelCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  brandLogoBox: {
    width: 44,
    height: 44,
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
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.primary,
  },
  modelContent: {
    flex: 1,
    gap: 3,
  },
  modelBrand: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  modelName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  modelMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  modelDot: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  modelParts: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  arrowIcon: {
    fontSize: 20,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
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
