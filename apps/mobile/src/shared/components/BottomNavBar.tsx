import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../utils/safe-area";
import { useKeyboardVisible } from "../hooks/useKeyboardVisible";
import { COLORS } from "../theme/colors";
import { FONT_FAMILY_BOLD, TYPOGRAPHY } from "../theme/typography";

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
  { key: "home", label: "Home", icon: "house" },
  { key: "categories", label: "Categories", icon: "layer-group" },
  { key: "search", label: "Search", icon: "magnifying-glass" },
  { key: "orders", label: "Orders", icon: "bag-shopping" },
  { key: "profile", label: "Account", icon: "circle-user" },
];

export function BottomNavBar({ activeTab, onSelectTab }: BottomNavBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [barWidth, setBarWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    TABS.findIndex((t) => t.key === activeTab)
  );
  const indicatorX = useRef(new Animated.Value(0)).current;
  const tabScales = useRef(
    TABS.map((t) => new Animated.Value(t.key === activeTab ? 1.08 : 1))
  ).current;

  useEffect(() => {
    if (barWidth > 0) {
      const innerWidth = barWidth - 8;
      const tabW = innerWidth / TABS.length;
      Animated.spring(indicatorX, {
        toValue: activeIdx * tabW,
        tension: 95,
        friction: 13,
        useNativeDriver: true,
      }).start();
    }

    TABS.forEach((t, idx) => {
      Animated.spring(tabScales[idx], {
        toValue: t.key === activeTab ? 1.08 : 1,
        tension: 120,
        friction: 10,
        useNativeDriver: true,
      }).start();
    });
  }, [activeIdx, activeTab, barWidth, indicatorX, tabScales]);

  if (keyboardVisible) return null;

  const tabWidth = barWidth > 8 ? (barWidth - 8) / TABS.length : 0;

  return (
    <View
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[
        styles.bottomNav,
        { paddingBottom: getBottomBarPadding(insets.bottom, 8) },
      ]}
    >
      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activeIndicatorWrap,
            {
              width: tabWidth,
              transform: [{ translateX: indicatorX }],
            },
          ]}
        >
          <View style={styles.activeIndicatorBar} />
        </Animated.View>
      ) : null}

      {TABS.map((tab, idx) => {
        const active = activeTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelectTab(tab.key)}
            style={[styles.bottomTab, active && styles.bottomTabActive]}
            accessibilityLabel={tab.label}
          >
            <Animated.View
              style={[
                styles.tabInner,
                { transform: [{ scale: tabScales[idx] }] },
              ]}
            >
              <FontAwesome6
                name={tab.icon}
                solid={active}
                size={19}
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
            </Animated.View>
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
    position: "relative",
  },
  activeIndicatorWrap: {
    position: "absolute",
    top: 0,
    left: 4,
    alignItems: "center",
  },
  activeIndicatorBar: {
    width: 34,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: COLORS.primary,
  },
  bottomTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  bottomTabActive: {
    backgroundColor: "transparent",
  },
  bottomTabLabel: {
    ...TYPOGRAPHY.navLabel,
    color: COLORS.onSurfaceVariant,
  },
  bottomTabLabelActive: {
    fontFamily: FONT_FAMILY_BOLD,
    color: COLORS.primary,
    fontWeight: "700",
  },
});
