import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface SearchSuggestion {
  id: string;
  text: string;
  type: "product" | "brand" | "category" | "sku";
  matchedText?: string;
}

interface SearchSuggestionsScreenProps {
  query: string;
  suggestions: SearchSuggestion[];
  onQueryChange: (query: string) => void;
  onSuggestionSelect: (suggestion: SearchSuggestion) => void;
  onBack: () => void;
  onClear: () => void;
}

const getSuggestionIcon = (type: SearchSuggestion["type"]): string => {
  switch (type) {
    case "product":
      return "ðŸ“¦";
    case "brand":
      return "ðŸ·ï¸";
    case "category":
      return "ðŸ“";
    case "sku":
      return "ðŸ”–";
    default:
      return "ðŸ”";
  }
};

const getSuggestionLabel = (type: SearchSuggestion["type"]): string => {
  switch (type) {
    case "product":
      return "Product";
    case "brand":
      return "Brand";
    case "category":
      return "Category";
    case "sku":
      return "SKU";
    default:
      return "";
  }
};

export function SearchSuggestionsScreen({
  query,
  suggestions,
  onQueryChange,
  onSuggestionSelect,
  onBack,
  onClear,
}: SearchSuggestionsScreenProps) {
  const renderSuggestion = ({
    item,
  }: {
    item: SearchSuggestion;
  }) => (
    <Pressable
      onPress={() => onSuggestionSelect(item)}
      style={styles.suggestionItem}
    >
      <View style={styles.suggestionIcon}>
        <Text style={styles.suggestionIconText}>{getSuggestionIcon(item.type)}</Text>
      </View>
      <View style={styles.suggestionContent}>
        <Text style={styles.suggestionText}>{item.text}</Text>
        <Text style={styles.suggestionType}>{getSuggestionLabel(item.type)}</Text>
      </View>
      <Text style={styles.arrowIcon}>â†’</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>âŒ•</Text>
          <TextInput
            value={query}
            onChangeText={onQueryChange}
            placeholder="Search products..."
            placeholderTextColor={COLORS.onSurfaceVariant}
            style={styles.searchInput}
            autoFocus
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={onClear} hitSlop={8}>
              <Text style={styles.clearText}>âœ•</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.container}>
        {suggestions.length > 0 ? (
          <>
            <View style={styles.resultHeader}>
              <Text style={styles.resultCount}>
                {suggestions.length} suggestion{suggestions.length !== 1 ? "s" : ""}
              </Text>
            </View>
            <FlatList
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              data={suggestions}
              renderItem={renderSuggestion}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          </>
        ) : query.length > 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>ðŸ”</Text>
            <Text style={styles.emptyTitle}>No suggestions found</Text>
            <Text style={styles.emptyText}>
              Try different keywords or browse by category
            </Text>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>âŒ¨ï¸</Text>
            <Text style={styles.emptyTitle}>Start typing to search</Text>
            <Text style={styles.emptyText}>
              We'll show suggestions as you type
            </Text>
          </View>
        )}
      </View>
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
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 18,
    color: COLORS.primary,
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
  container: {
    flex: 1,
  },
  resultHeader: {
    padding: 16,
    paddingBottom: 8,
  },
  resultCount: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "600",
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    gap: 8,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionIconText: {
    fontSize: 20,
  },
  suggestionContent: {
    flex: 1,
    gap: 2,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  suggestionType: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  arrowIcon: {
    fontSize: 16,
    color: COLORS.onSurfaceVariant,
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
