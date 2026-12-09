import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../../shared/theme/colors";

interface SplashScreenProps {
  statusText?: string;
}

export function SplashScreen({
  statusText = "Checking authentication...",
}: SplashScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.logoWrapper}>
        <Image
          source={require("../../../../assets/logo.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="VRShop1 Logo"
        />
      </View>

      <Text style={styles.brandTitle}>VRShop1</Text>
      <Text style={styles.brandSubtitle}>Mobile Spare Parts ⬢ B2C &amp; B2B</Text>

      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primaryPurple} />
        <Text style={styles.statusText}>{statusText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primaryPurple,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 24,
    padding: 8,
  },
  logo: {
    width: "100%",
    height: "100%",
    borderRadius: 68,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.primaryPurple,
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.mainText,
    opacity: 0.72,
  },
  loaderContainer: {
    marginTop: 40,
    alignItems: "center",
    gap: 12,
  },
  statusText: {
    fontSize: 13,
    color: COLORS.mainText,
    opacity: 0.65,
  },
});
