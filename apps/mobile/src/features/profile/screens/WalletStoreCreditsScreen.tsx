import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../shared/theme/colors";

interface Transaction {
  id: string;
  type: "credit" | "debit";
  amount: number;
  description: string;
  date: string;
  balance: number;
}

interface WalletStoreCreditsScreenProps {
  balance: number;
  userName: string;
  onBack: () => void;
  onAddMoney?: (amount: number) => void;
  onTransactionPress?: (transaction: Transaction) => void;
}

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: "1",
    type: "credit",
    amount: 500,
    description: "Refund for Order #12345",
    date: "2024-01-18",
    balance: 2500,
  },
  {
    id: "2",
    type: "debit",
    amount: 1200,
    description: "Payment for Order #12340",
    date: "2024-01-15",
    balance: 2000,
  },
  {
    id: "3",
    type: "credit",
    amount: 2000,
    description: "Wallet top-up via UPI",
    date: "2024-01-12",
    balance: 3200,
  },
  {
    id: "4",
    type: "debit",
    amount: 850,
    description: "Payment for Order #12325",
    date: "2024-01-10",
    balance: 1200,
  },
  {
    id: "5",
    type: "credit",
    amount: 300,
    description: "Cashback on Order #12320",
    date: "2024-01-08",
    balance: 2050,
  },
];

export function WalletStoreCreditsScreen({
  balance = 2500,
  userName,
  onBack,
  onAddMoney,
  onTransactionPress,
}: WalletStoreCreditsScreenProps) {
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [addAmount, setAddAmount] = useState("");

  const formatINR = (amount: number) => `â‚¹${amount.toLocaleString("en-IN")}`;

  const quickAmounts = [500, 1000, 2000, 5000];

  const handleAddMoney = () => {
    const amount = parseInt(addAmount, 10);
    if (!isNaN(amount) && amount > 0) {
      onAddMoney?.(amount);
      setAddAmount("");
      setShowAddMoney(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Wallet & Store Credits</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <View style={styles.walletIcon}>
              <Text style={styles.walletIconText}>ðŸ’³</Text>
            </View>
          </View>
          <Text style={styles.balanceAmount}>{formatINR(balance)}</Text>
          <Text style={styles.balanceSubtext}>{userName}</Text>
          
          <Pressable
            onPress={() => setShowAddMoney(!showAddMoney)}
            style={styles.addMoneyButton}
          >
            <Text style={styles.addMoneyButtonText}>
              {showAddMoney ? "Cancel" : "+ Add Money"}
            </Text>
          </Pressable>
        </View>

        {/* Add Money Section */}
        {showAddMoney && (
          <View style={styles.addMoneySection}>
            <Text style={styles.sectionTitle}>Enter Amount</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputContainer}>
                <Text style={styles.currencyPrefix}>â‚¹</Text>
                <TextInput
                  value={addAmount}
                  onChangeText={(text) => setAddAmount(text.replace(/[^0-9]/g, ""))}
                  placeholder="0"
                  placeholderTextColor={COLORS.onSurfaceVariant}
                  style={styles.input}
                  keyboardType="number-pad"
                />
              </View>
              <Pressable
                onPress={handleAddMoney}
                style={[
                  styles.proceedButton,
                  !addAmount && styles.proceedButtonDisabled,
                ]}
                disabled={!addAmount}
              >
                <Text style={styles.proceedButtonText}>Add</Text>
              </Pressable>
            </View>

            {/* Quick Amounts */}
            <View style={styles.quickAmountsRow}>
              {quickAmounts.map((amount) => (
                <Pressable
                  key={amount}
                  onPress={() => setAddAmount(amount.toString())}
                  style={styles.quickAmountChip}
                >
                  <Text style={styles.quickAmountText}>{formatINR(amount)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Benefits Info */}
        <View style={styles.benefitsCard}>
          <Text style={styles.benefitsTitle}>ðŸ’¡ Wallet Benefits</Text>
          <View style={styles.benefitsList}>
            <Text style={styles.benefitItem}>â€¢ Faster checkout - no payment gateway</Text>
            <Text style={styles.benefitItem}>â€¢ Instant refunds credited to wallet</Text>
            <Text style={styles.benefitItem}>â€¢ Exclusive cashback offers</Text>
            <Text style={styles.benefitItem}>â€¢ Secure & encrypted transactions</Text>
          </View>
        </View>

        {/* Transaction History */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Transaction History</Text>
          {SAMPLE_TRANSACTIONS.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>ðŸ“„</Text>
              <Text style={styles.emptyTitle}>No transactions yet</Text>
              <Text style={styles.emptySub}>
                Your wallet transaction history will appear here
              </Text>
            </View>
          ) : (
            <View style={styles.transactionsContainer}>
              {SAMPLE_TRANSACTIONS.map((transaction) => (
                <Pressable
                  key={transaction.id}
                  onPress={() => onTransactionPress?.(transaction)}
                  style={styles.transactionCard}
                >
                  <View style={styles.transactionLeft}>
                    <View
                      style={[
                        styles.transactionIcon,
                        transaction.type === "credit"
                          ? styles.transactionIconCredit
                          : styles.transactionIconDebit,
                      ]}
                    >
                      <Text style={styles.transactionIconText}>
                        {transaction.type === "credit" ? "+" : "âˆ’"}
                      </Text>
                    </View>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionDescription}>
                        {transaction.description}
                      </Text>
                      <Text style={styles.transactionDate}>{transaction.date}</Text>
                    </View>
                  </View>

                  <View style={styles.transactionRight}>
                    <Text
                      style={[
                        styles.transactionAmount,
                        transaction.type === "credit"
                          ? styles.transactionAmountCredit
                          : styles.transactionAmountDebit,
                      ]}
                    >
                      {transaction.type === "credit" ? "+" : "âˆ’"}
                      {formatINR(transaction.amount)}
                    </Text>
                    <Text style={styles.transactionBalance}>
                      Bal: {formatINR(transaction.balance)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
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
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  balanceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 24,
    gap: 12,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primaryContainer,
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  walletIconText: {
    fontSize: 20,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "800",
    color: COLORS.onPrimary,
  },
  balanceSubtext: {
    fontSize: 13,
    color: COLORS.primaryContainer,
    fontWeight: "500",
  },
  addMoneyButton: {
    backgroundColor: COLORS.onPrimary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  addMoneyButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
  addMoneySection: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  inputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 14,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  proceedButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  proceedButtonDisabled: {
    opacity: 0.5,
  },
  proceedButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onPrimary,
  },
  quickAmountsRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickAmountChip: {
    flex: 1,
    backgroundColor: COLORS.primaryContainer,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  quickAmountText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.onPrimaryContainer,
  },
  benefitsCard: {
    backgroundColor: COLORS.infoContainer,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  benefitsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.onInfoContainer,
  },
  benefitsList: {
    gap: 6,
  },
  benefitItem: {
    fontSize: 12,
    color: COLORS.onInfoContainer,
    lineHeight: 18,
  },
  historySection: {
    gap: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 32,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
  },
  transactionsContainer: {
    gap: 10,
  },
  transactionCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  transactionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  transactionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  transactionIconCredit: {
    backgroundColor: COLORS.successContainer,
  },
  transactionIconDebit: {
    backgroundColor: COLORS.errorContainer,
  },
  transactionIconText: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.onSurface,
  },
  transactionInfo: {
    flex: 1,
    gap: 2,
  },
  transactionDescription: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.onSurface,
  },
  transactionDate: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  transactionRight: {
    alignItems: "flex-end",
    gap: 2,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: "800",
  },
  transactionAmountCredit: {
    color: COLORS.success,
  },
  transactionAmountDebit: {
    color: COLORS.error,
  },
  transactionBalance: {
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
});
