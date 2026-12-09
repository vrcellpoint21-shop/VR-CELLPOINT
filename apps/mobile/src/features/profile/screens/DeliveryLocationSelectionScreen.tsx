import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface Location {
  id: string;
  name: string;
  type: "city" | "pincode" | "area";
  state?: string;
  pincode?: string;
  isServiceable: boolean;
}

interface DeliveryLocationSelectionScreenProps {
  currentLocation?: Location;
  recentLocations: Location[];
  popularLocations: Location[];
  onLocationSelect: (location: Location) => void;
  onSearchLocations: (query: string) => Promise<Location[]>;
  onUseCurrentLocation: () => void;
  onBack: () => void;
}

export function DeliveryLocationSelectionScreen({
  currentLocation,
  recentLocations,
  popularLocations,
  onLocationSelect,
  onSearchLocations,
  onUseCurrentLocation,
  onBack,
}: DeliveryLocationSelectionScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await onSearchLocations(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const renderLocation = ({ item }: { item: Location }) => (
    <Pressable
      onPress={() => item.isServiceable && onLocationSelect(item)}
      style={[
        styles.locationItem,
        !item.isServiceable && styles.locationItemDisabled,
      ]}
      disabled={!item.isServiceable}
    >
      <View style={styles.locationIcon}>
        <Text style={styles.locationIconText}>
          {item.type === "city" ? "ðŸ™ï¸" : item.type === "pincode" ? "ðŸ“" : "ðŸ“Œ"}
        </Text>
      </View>
      <View style={styles.locationContent}>
        <Text style={styles.locationName}>{item.name}</Text>
        {item.state && (
          <Text style={styles.locationMeta}>
            {item.state}
            {item.pincode ? ` Â· ${item.pincode}` : ""}
          </Text>
        )}
        {!item.isServiceable && (
          <Text style={styles.notServiceableText}>Not serviceable</Text>
        )}
      </View>
      {item.isServiceable && <Text style={styles.arrowIcon}>â†’</Text>}
    </Pressable>
  );

  const displayResults = searchQuery.trim().length >= 2 ? searchResults : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Select Location</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>ðŸ“</Text>
          <TextInput
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Search city, area or pincode..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            autoCapitalize="words"
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable onPress={() => handleSearch("")} hitSlop={8}>
              <Text style={styles.clearText}>âœ•</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={onUseCurrentLocation}
          style={styles.currentLocationBtn}
        >
          <Text style={styles.gpsIcon}>ðŸŽ¯</Text>
          <Text style={styles.currentLocationText}>Use Current Location</Text>
        </Pressable>
      </View>

      {searchQuery.trim().length >= 2 ? (
        <View style={styles.resultsContainer}>
          {isSearching ? (
            <View style={styles.loadingState}>
              <Text style={styles.loadingText}>Searching...</Text>
            </View>
          ) : displayResults.length > 0 ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Search Results</Text>
                <Text style={styles.resultCount}>
                  {displayResults.length} location{displayResults.length !== 1 ? "s" : ""}
                </Text>
              </View>
              <FlatList
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                data={displayResults}
                renderItem={renderLocation}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
              />
            </>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>ðŸ”</Text>
              <Text style={styles.emptyTitle}>No locations found</Text>
              <Text style={styles.emptyText}>
                Try searching by city name or pincode
              </Text>
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {currentLocation && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Current Location</Text>
              </View>
              <Pressable
                onPress={() => onLocationSelect(currentLocation)}
                style={styles.currentLocationCard}
              >
                <View style={styles.currentLocationIcon}>
                  <Text style={styles.currentLocationIconText}>âœ“</Text>
                </View>
                <View style={styles.locationContent}>
                  <Text style={styles.currentLocationName}>
                    {currentLocation.name}
                  </Text>
                  {currentLocation.state && (
                    <Text style={styles.locationMeta}>
                      {currentLocation.state}
                      {currentLocation.pincode
                        ? ` Â· ${currentLocation.pincode}`
                        : ""}
                    </Text>
                  )}
                </View>
              </Pressable>
            </View>
          )}

          {recentLocations.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent</Text>
              </View>
              <View style={styles.locationsList}>
                {recentLocations.map((location) => (
                  <View key={location.id}>
                    {renderLocation({ item: location })}
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Popular Locations</Text>
            </View>
            <View style={styles.locationsList}>
              {popularLocations.map((location) => (
                <View key={location.id}>
                  {renderLocation({ item: location })}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}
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
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  searchContainer: {
    padding: 16,
    gap: 12,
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
  searchIcon: {
    fontSize: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.onSurface,
    fontWeight: "500",
  },
  clearText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    fontWeight: "700",
  },
  currentLocationBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  gpsIcon: {
    fontSize: 20,
  },
  currentLocationText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  resultsContainer: {
    flex: 1,
  },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  resultCount: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  listContent: {
    padding: 16,
    gap: 8,
  },
  locationsList: {
    gap: 8,
  },
  locationItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  locationItemDisabled: {
    opacity: 0.5,
  },
  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  locationIconText: {
    fontSize: 20,
  },
  locationContent: {
    flex: 1,
    gap: 2,
  },
  locationName: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  locationMeta: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  notServiceableText: {
    fontSize: 11,
    color: COLORS.error,
    fontWeight: "600",
    marginTop: 2,
  },
  arrowIcon: {
    fontSize: 16,
    color: COLORS.onSurfaceVariant,
  },
  currentLocationCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  currentLocationIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  currentLocationIconText: {
    fontSize: 20,
    color: COLORS.onPrimary,
  },
  currentLocationName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
  },
});
