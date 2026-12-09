import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { COLORS } from "../shared/theme/colors";

interface LogoutConfirmationScreenProps {
  visible: boolean;
  userName?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LogoutConfirmationScreen({
  visible,
  userName = "User",
  onConfirm,
  onCancel,
}: LogoutConfirmationScreenProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>ðŸ‘‹</Text>
          </View>

          <Text style={styles.title}>Logout Confirmation</Text>
          <Text style={styles.message}>
            Hey {userName}, are you sure you want to logout from your account?
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              â€¢ Your cart items will be saved{"\n"}
              â€¢ You'll need to login again{"\n"}
              â€¢ Active orders remain accessible
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable onPress={onConfirm} style={styles.logoutButton}>
              <Text style={styles.logoutButtonText}>Yes, Logout</Text>
            </Pressable>

            <Pressable onPress={onCancel} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modal: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 16,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.warningContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconText: {
    fontSize: 36,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.onSurface,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 20,
  },
  infoBox: {
    width: "100%",
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 14,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.onSurface,
    lineHeight: 18,
  },
  actions: {
    width: "100%",
    gap: 10,
    marginTop: 8,
  },
  logoutButton: {
    backgroundColor: COLORS.error,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  cancelButton: {
    backgroundColor: COLORS.surfaceContainerLow,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
});
