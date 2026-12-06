import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../theme/colors";

interface AppInitializationScreenProps {
  onComplete: () => void;
}

export function AppInitializationScreen({ onComplete }: AppInitializationScreenProps) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Initializing...");
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Simulate initialization steps
    const steps = [
      { delay: 0, progress: 0, status: "Initializing..." },
      { delay: 500, progress: 20, status: "Loading configuration..." },
      { delay: 1000, progress: 40, status: "Connecting to server..." },
      { delay: 1500, progress: 60, status: "Loading products..." },
      { delay: 2000, progress: 80, status: "Setting up your account..." },
      { delay: 2500, progress: 100, status: "Almost ready..." },
    ];

    steps.forEach(({ delay, progress: p, status: s }) => {
      setTimeout(() => {
        setProgress(p);
        setStatus(s);
      }, delay);
    });

    // Complete initialization
    setTimeout(() => {
      onComplete();
    }, 3000);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>VR</Text>
          </View>
          <Text style={styles.brandName}>VRCELL POINT</Text>
          <Text style={styles.brandTagline}>Mobile Spare Parts</Text>
        </View>

        {/* Progress Section */}
        <View style={styles.progressSection}>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>{progress}%</Text>
          <Text style={styles.statusText}>{status}</Text>
        </View>

        {/* Loading Indicator */}
        <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Powered by VRCELL POINT</Text>
          <Text style={styles.versionText}>Version 1.0.0</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  container: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: 60,
  },
  logoBox: {
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: COLORS.onPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 40,
    fontWeight: "900",
    color: COLORS.primary,
  },
  brandName: {
    fontSize: 28,
    fontWeight: "900",
    color: COLORS.onPrimary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  brandTagline: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primaryContainer,
    letterSpacing: 1,
  },
  progressSection: {
    width: "100%",
    alignItems: "center",
    gap: 12,
  },
  progressBarContainer: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: COLORS.onPrimary,
  },
  progressText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.primaryContainer,
  },
  loader: {
    marginTop: 20,
  },
  footer: {
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primaryContainer,
  },
  versionText: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.primaryContainer,
    opacity: 0.8,
  },
});
