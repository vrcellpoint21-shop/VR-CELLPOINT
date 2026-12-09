import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface RecentSearch {
  id: string;
  query: string;
  timestamp: Date;
  resultCount?: number;
}

interface RecentSearchesScreenProps {
  recentSearches: RecentSearch[];
  onSearchSelect: (query: string) => void;
  onSearchRemove: (id: string) => void;
  onClearAll: () => void;
  onBack: () => void;
}

const formatTimeAgo = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

export function RecentSearchesScreen({
  recentSearches,
  onSearchSelect,
  onSearchRemove,
  onClearAll,
  onBack,
}: RecentSearchesScreenProps) {
  const renderSearch = ({ item }: { item: RecentSearch }) => (
    <Pressable
      onPress={() => onSearchSelect(item.query)}
      style={styles.searchItem}
    >
      <View style={styles.searchIcon}>
        <Text style={styles.searchIconText}>ðŸ•</Text>
      </View>
      <View style={styles.searchContent}>
        <Text style={styles.searchQuery}>{item.query}</Text>
        <View style={styles.searchMeta}>
          <Text style={styles.searchTime}>{formatTimeAgo(item.timestamp)}</Text>
          {item.resultCount !== undefined && (
            <>
              <Text style={styles.searchMetaDivider}>Â·</Text>
              <Text style={styles.searchResults}>
                {item.resultCount} result{item.resultCount !== 1 ? "s" : ""}
              </Text>
            </>
          )}
        </View>
      </View>
      <Pressable
        onPress={() => onSearchRemove(item.id)}
        hitSlop={8}
        style={styles.removeBtn}
      >
        <Text style={styles.removeIcon}>âœ•</Text>
      </Pressable>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Recent Searches</Text>
        {recentSearches.length > 0 && (
          <Pressable onPress={onClearAll}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.container}>
        {recentSearches.length > 0 ? (
          <FlatList
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            data={recentSearches}
            renderItem={renderSearch}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>ðŸ•</Text>
            <Text style={styles.emptyTitle}>No recent searches</Text>
            <Text style={styles.emptyText}>
              Your search history will appear here
            </Text>
            <Pressable style={styles.exploreBtn} onPress={onBack}>
              <Text style={styles.exploreBtnText}>Start Searching</Text>
            </Pressable>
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
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.error,
  },
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 8,
  },
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  searchIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  searchIconText: {
    fontSize: 20,
  },
  searchContent: {
    flex: 1,
    gap: 4,
  },
  searchQuery: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  searchMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  searchTime: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  searchMetaDivider: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  searchResults: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  removeBtn: {
    padding: 4,
  },
  removeIcon: {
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
  exploreBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  exploreBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.onPrimary,
  },
});
