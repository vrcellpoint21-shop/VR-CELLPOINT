import React from "react";
import { Image, StyleSheet, View } from "react-native";

interface SplashScreenProps {
  statusText?: string;
}

export function SplashScreen(_props: SplashScreenProps) {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../../../assets/branding/splash.png")}
        style={styles.splashImage}
        resizeMode="cover"
        accessibilityLabel="VR Mall Splash Screen"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  splashImage: {
    width: "100%",
    height: "100%",
  },
});
