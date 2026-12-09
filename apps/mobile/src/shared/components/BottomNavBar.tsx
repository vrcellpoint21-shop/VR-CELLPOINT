import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../utils/safe-area";
import { useKeyboardVisible } from "../hooks/useKeyboardVisible";
import { COLORS } from "../theme/colors";

export type BottomNavTabKey =
  | "home"
  | "categories"
  | "search"
  | "orders"
  | "profile";

interface BottomNavBarProps {
  activeTab: BottomNavTabKey;
  onSelectTab: (tab: BottomNavTabKey) => void;
}

const TABS: Array<{ key: BottomNavTabKey; label: string; icon: string }> = [
  { key: "home", label: "Home", icon: "home" },
  { key: "categories", label: "Categories", icon: "th-large" },
  { key: "search", label: "Search", icon: "search" },
  { key: "orders", label: "Orders", icon: "box" },
  { key: "profile", label: "Profile", icon: "user" },
];

export function BottomNavBar({ activeTab, onSelectTab }: BottomNavBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  if (keyboardVisible) return null;

  return (
    <View
      style={[
        styles.bottomNav,
        { paddingBottom: getBottomBarPadding(insets.bottom, 8) },
      ]}
    >
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelectTab(tab.key)}
            style={styles.bottomTab}
            accessibilityLabel={tab.label}
          >
            <FontAwesome5
              name={tab.icon}
              solid={active}
              size={17}
              color={active ? COLORS.primary : COLORS.onSurfaceVariant}
            />
            <Text
              style={[
                styles.bottomTabLabel,
                active && styles.bottomTabLabelActive,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  bottomTab: { flex: 1, alignItems: "center", gap: 2 },
  bottomTabLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.onSurfaceVariant,
  },
  bottomTabLabelActive: { color: COLORS.primary, fontWeight: "700" },
});
