import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

type PaymentStatus = "processing" | "verifying" | "success" | "failed";

interface PaymentProcessingScreenProps {
  orderNumber: string;
  amount: number;
  paymentMethod: string;
  onComplete: (success: boolean) => void;
}

export function PaymentProcessingScreen({
  orderNumber,
  amount,
  paymentMethod,
  onComplete,
}: PaymentProcessingScreenProps) {
  const [status, setStatus] = useState<PaymentStatus>("processing");
  const [message, setMessage] = useState("Processing payment...");
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));

  useEffect(() => {
    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Simulate payment processing steps
    const steps = [
      { delay: 0, status: "processing" as PaymentStatus, message: "Processing payment..." },
      { delay: 1500, status: "processing" as PaymentStatus, message: "Connecting to payment gateway..." },
      { delay: 3000, status: "verifying" as PaymentStatus, message: "Verifying transaction..." },
      { delay: 4500, status: "verifying" as PaymentStatus, message: "Confirming with bank..." },
      { delay: 6000, status: "success" as PaymentStatus, message: "Payment successful!" },
    ];

    steps.forEach(({ delay, status: s, message: m }) => {
      setTimeout(() => {
        setStatus(s);
        setMessage(m);
      }, delay);
    });

    // Complete after animation
    setTimeout(() => {
      onComplete(true);
    }, 7000);
  }, []);

  const formatINR = (amount: number) => `â‚¹${amount.toLocaleString("en-IN")}`;

  const getStatusColor = () => {
    switch (status) {
      case "success":
        return COLORS.success;
      case "failed":
        return COLORS.error;
      default:
        return COLORS.primary;
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "success":
        return "âœ“";
      case "failed":
        return "âœ•";
      case "verifying":
        return "ðŸ”’";
      default:
        return "ðŸ’³";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <Animated.View
        style={[
          styles.container,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Status Icon */}
        <View style={[styles.iconCircle, { backgroundColor: getStatusColor() + "20" }]}>
          <Text style={styles.iconText}>{getStatusIcon()}</Text>
        </View>

        {/* Status Message */}
        <Text style={styles.statusTitle}>{message}</Text>

        {/* Loading Indicator */}
        {(status === "processing" || status === "verifying") && (
          <ActivityIndicator size="large" color={getStatusColor()} style={styles.loader} />
        )}

        {/* Payment Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order Number</Text>
            <Text style={styles.detailValue}>{orderNumber}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={[styles.detailValue, styles.amountValue]}>
              {formatINR(amount)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method</Text>
            <Text style={styles.detailValue}>{paymentMethod}</Text>
          </View>
        </View>

        {/* Security Info */}
        <View style={styles.securityCard}>
          <Text style={styles.securityIcon}>ðŸ”’</Text>
          <View style={styles.securityContent}>
            <Text style={styles.securityTitle}>Secure Payment</Text>
            <Text style={styles.securityText}>
              Your payment is encrypted and processed securely through our
              PCI-DSS compliant gateway
            </Text>
          </View>
        </View>

        {/* Processing Steps */}
        <View style={styles.stepsCard}>
          <View
            style={[
              styles.step,
              (status === "processing" ||
                status === "verifying" ||
                status === "success") &&
                styles.stepActive,
            ]}
          >
            <View style={styles.stepDot} />
            <Text style={styles.stepText}>Payment initiated</Text>
          </View>
          <View
            style={[
              styles.step,
              (status === "verifying" || status === "success") && styles.stepActive,
            ]}
          >
            <View style={styles.stepDot} />
            <Text style={styles.stepText}>Bank verification</Text>
          </View>
          <View style={[styles.step, status === "success" && styles.stepActive]}>
            <View style={styles.stepDot} />
            <Text style={styles.stepText}>Payment confirmed</Text>
          </View>
        </View>

        {/* Warning Text */}
        <Text style={styles.warningText}>
          Please do not close this screen or press back button
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconText: {
    fontSize: 56,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  loader: {
    marginVertical: 10,
  },
  detailsCard: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: "700",
  },
  amountValue: {
    fontSize: 16,
    color: COLORS.primary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
  },
  securityCard: {
    width: "100%",
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.successContainer,
    borderRadius: 14,
    padding: 14,
  },
  securityIcon: {
    fontSize: 24,
  },
  securityContent: {
    flex: 1,
    gap: 4,
  },
  securityTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSuccessContainer,
  },
  securityText: {
    fontSize: 11,
    color: COLORS.onSuccessContainer,
    lineHeight: 16,
  },
  stepsCard: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    opacity: 0.4,
  },
  stepActive: {
    opacity: 1,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  stepText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  warningText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 8,
  },
});
