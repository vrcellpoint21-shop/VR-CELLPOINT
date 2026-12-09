import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

export interface MobileNotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsScreenProps {
  notifications: MobileNotificationItem[];
  onBack: () => void;
  onMarkAllRead: () => void;
}

export function NotificationsScreen({
  notifications,
  onBack,
  onMarkAllRead,
}: NotificationsScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
            <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        {notifications.length > 0 ? (
          <Pressable onPress={onMarkAllRead}>
            <Text style={styles.markReadText}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySub}>
              Order confirmations, Cashfree payment updates, and B2B approval alerts will appear here.
            </Text>
          </View>
        ) : (
          notifications.map((n) => (
            <View
              key={n.id}
              style={[styles.card, !n.isRead && styles.cardUnread]}
            >
              <Text style={styles.typeLabel}>{n.type}</Text>
              <Text style={styles.title}>{n.title}</Text>
              <Text style={styles.body}>{n.body}</Text>
            </View>
          ))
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
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  backGlyph: { fontSize: 18, fontWeight: "700", color: COLORS.onSurface },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  markReadText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 10 },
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
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 4,
  },
  cardUnread: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceContainerLow },
  typeLabel: { fontSize: 10, fontWeight: "700", color: COLORS.primary },
  title: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  body: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 18 },
});
