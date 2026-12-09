import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { getBottomBarPadding } from "../../../shared/utils/safe-area";
import { getApiBaseUrl } from "../../../shared/api/client";
import { COLORS } from "../../../shared/theme/colors";

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface SupportTicket {
  id: string;
  ticketCode: string;
  title: string;
  category: string;
  status: "OPEN" | "RMA_APPROVED" | "RESOLVED";
  orderNumber: string;
  sku: string;
  createdAtLabel: string;
  latestMessage: string;
  pickupInfo?: string;
}

interface HelpSupportScreenProps {
  accessToken?: string;
  onBack: () => void;
  onOpenReturnRequest?: () => void;
}

// â”€â”€â”€ Status pill â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const STATUS_CONFIG: Record<
  SupportTicket["status"],
  { label: string; bg: string; text: string }
> = {
  OPEN: {
    label: "Open",
    bg: COLORS.warningContainer,
    text: COLORS.onWarningContainer,
  },
  RMA_APPROVED: {
    label: "RMA In Review",
    bg: COLORS.primaryContainer,
    text: COLORS.onPrimaryContainer,
  },
  RESOLVED: {
    label: "Resolved",
    bg: COLORS.successContainer,
    text: COLORS.onSuccessContainer,
  },
};

function StatusPill({ status }: { status: SupportTicket["status"] }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <View style={[pillStyles.pill, { backgroundColor: cfg.bg }]}>
      <Text style={[pillStyles.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

const pillStyles = StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  text: { fontSize: 11, fontWeight: "700" },
});

// â”€â”€â”€ New ticket modal (inline sheet) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface NewTicketSheetProps {
  accessToken?: string;
  apiBase: string;
  onCreated: (ticket: SupportTicket) => void;
  onClose: () => void;
}

function NewTicketSheet({
  accessToken,
  apiBase,
  onCreated,
  onClose,
}: NewTicketSheetProps) {
  const [category, setCategory] = useState<"RMA Claim" | "GST Invoice" | "General">("RMA Claim");
  const [title, setTitle] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [sku, setSku] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (title.trim().length < 5) { setError("Give a brief title (at least 5 chars)."); return; }
    if (orderNumber.trim().length < 2) { setError("Enter your order number."); return; }
    if (sku.trim().length < 2) { setError("Enter the product SKU."); return; }
    if (message.trim().length < 10) { setError("Describe your issue in at least 10 characters."); return; }

    setSubmitting(true);
    try {
      if (apiBase && accessToken) {
        const res = await fetch(`${apiBase}/api/mobile/support`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ category, title, orderNumber, sku, message }),
        });
        const json = (await res.json()) as { ticket?: SupportTicket; error?: string };
        if (!res.ok) { setError(json.error ?? "Unable to submit ticket."); return; }
        if (json.ticket) { onCreated(json.ticket); return; }
      }
      // Offline placeholder
      onCreated({
        id: `local-${Date.now()}`,
        ticketCode: `#TKT-LOCAL`,
        title: title.trim(),
        category,
        status: "OPEN",
        orderNumber: orderNumber.trim(),
        sku: sku.trim(),
        createdAtLabel: "Just now",
        latestMessage: message.trim(),
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={sheetStyles.overlay}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={sheetStyles.sheet}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={sheetStyles.sheetHeader}>
            <Text style={sheetStyles.sheetTitle}>New Support Request</Text>
            <Pressable onPress={onClose} style={sheetStyles.closeBtn} accessibilityLabel="Close">
              <Text style={sheetStyles.closeGlyph}>âœ•</Text>
            </Pressable>
          </View>

          {error ? (
            <View style={sheetStyles.errorBanner}>
              <Text style={sheetStyles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={sheetStyles.label}>Category</Text>
          <View style={sheetStyles.catRow}>
            {(["RMA Claim", "GST Invoice", "General"] as const).map((c) => (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[sheetStyles.catChip, category === c && sheetStyles.catChipActive]}
              >
                <Text
                  style={[sheetStyles.catChipText, category === c && sheetStyles.catChipTextActive]}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={sheetStyles.label}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. DOA display â€“ S23 Ultra order"
            returnKeyType="next"
            style={sheetStyles.input}
          />

          <View style={sheetStyles.row2}>
            <View style={sheetStyles.flex1}>
              <Text style={sheetStyles.label}>Order No.</Text>
              <TextInput
                value={orderNumber}
                onChangeText={setOrderNumber}
                placeholder="#VP-XXXXX"
                autoCapitalize="characters"
                returnKeyType="next"
                style={sheetStyles.input}
              />
            </View>
            <View style={sheetStyles.flex1}>
              <Text style={sheetStyles.label}>SKU</Text>
              <TextInput
                value={sku}
                onChangeText={setSku}
                placeholder="VP-S23U-DSP"
                autoCapitalize="characters"
                returnKeyType="next"
                style={sheetStyles.input}
              />
            </View>
          </View>

          <Text style={sheetStyles.label}>Describe the issue</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Include photos/videos description, defect details, and when the issue was noticed."
            style={[sheetStyles.input, sheetStyles.textArea]}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={sheetStyles.submitBtn}
            accessibilityRole="button"
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <Text style={sheetStyles.submitBtnText}>Submit Request</Text>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const sheetStyles = StyleSheet.create({
  overlay: {
    position: "absolute",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    zIndex: 100,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
    maxHeight: "90%",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 17, fontWeight: "700", color: COLORS.onSurface },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: "center",
    justifyContent: "center",
  },
  closeGlyph: { fontSize: 14, color: COLORS.onSurfaceVariant },
  errorBanner: { backgroundColor: COLORS.errorContainer, borderRadius: 10, padding: 10 },
  errorText: { fontSize: 12, fontWeight: "600", color: COLORS.onErrorContainer },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.onSurfaceVariant },
  catRow: { flexDirection: "row", gap: 8 },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  catChipActive: { backgroundColor: COLORS.primaryContainer, borderColor: COLORS.primary },
  catChipText: { fontSize: 12, fontWeight: "600", color: COLORS.onSurfaceVariant },
  catChipTextActive: { color: COLORS.onPrimaryContainer },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  textArea: { height: 90, paddingTop: 10 },
  row2: { flexDirection: "row", gap: 10 },
  flex1: { flex: 1, gap: 6 },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});

// â”€â”€â”€ FAQ items â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const FAQ_ITEMS = [
  {
    q: "How to test OLED displays before gluing?",
    a: "Connect the flex cable to the motherboard and test touch, brightness, and dead pixels for 5 minutes before removing the protective film or warranty stamp.",
  },
  {
    q: "What voids the replacement warranty?",
    a: "Physical cracks, torn flex cables, adhesive residue, or tampered VRShop1 security seals are not eligible for RMA.",
  },
  {
    q: "How long does RMA pickup take?",
    a: "BlueDart reverse pickup is typically scheduled within 24â€“48 business hours of RMA approval. Keep the original packaging intact.",
  },
];

// â”€â”€â”€ Main screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function HelpSupportScreen({
  accessToken,
  onBack,
  onOpenReturnRequest,
}: HelpSupportScreenProps) {
  const insets = useSafeAreaInsets();
  const apiBase = getApiBaseUrl();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newTicketCategory, setNewTicketCategory] = useState<"RMA" | "GST" | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const loadTickets = useCallback(async () => {
    if (!accessToken || !apiBase) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/mobile/support`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = (await res.json()) as { tickets?: SupportTicket[]; error?: string };
      if (res.ok && json.tickets) setTickets(json.tickets);
    } catch {
      // Non-fatal â€” show static FAQ even if tickets fail
    } finally {
      setLoading(false);
    }
  }, [accessToken, apiBase]);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const handleTicketCreated = (ticket: SupportTicket) => {
    setTickets((prev) => [ticket, ...prev]);
    setShowNewTicket(false);
    setNewTicketCategory(null);
  };

  const openNewTicket = (cat: "RMA" | "GST") => {
    setNewTicketCategory(cat);
    setShowNewTicket(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
          <FontAwesome5 name="arrow-left" size={16} color={COLORS.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Help &amp; RMA Support</Text>
          <Text style={styles.headerSub}>Avg. response: 15 mins â€¢ Monâ€“Sat</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Active tickets */}
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading your ticketsâ€¦</Text>
          </View>
        ) : tickets.length > 0 ? (
          tickets.map((t) => (
            <View key={t.id} style={styles.ticketCard}>
              <View style={styles.ticketTopRow}>
                <Text style={styles.ticketCode}>{t.ticketCode}</Text>
                <StatusPill status={t.status} />
              </View>
              <Text style={styles.ticketTitle}>{t.title}</Text>
              <Text style={styles.ticketMeta}>
                Order {t.orderNumber} Â· {t.sku}
              </Text>
              {t.pickupInfo ? (
                <Pressable
                  onPress={onOpenReturnRequest}
                  style={styles.pickupRow}
                  accessibilityRole="button"
                >
                  <Text style={styles.pickupText} numberOfLines={2}>
                    {t.pickupInfo}
                  </Text>
                  <Text style={styles.pickupArrow}>â€º</Text>
                </Pressable>
              ) : (
                <Text style={styles.ticketLatest} numberOfLines={2}>
                  {t.latestMessage}
                </Text>
              )}
              <Text style={styles.ticketTime}>{t.createdAtLabel}</Text>
            </View>
          ))
        ) : !loading && accessToken ? (
          <View style={styles.emptyTickets}>
            <Text style={styles.emptyTitle}>No support requests yet</Text>
            <Text style={styles.emptySub}>
              Use the action cards below to raise an RMA claim or GST invoice query.
            </Text>
          </View>
        ) : null}

        {/* Quick-action cards */}
        <View style={styles.grid2}>
          <Pressable
            onPress={() => openNewTicket("RMA")}
            style={styles.actionCard}
            accessibilityRole="button"
          >
            <Text style={styles.actionIcon}>â†©</Text>
            <Text style={styles.actionTitle}>New RMA Claim</Text>
            <Text style={styles.actionSub}>DOA or defect</Text>
          </Pressable>
          <Pressable
            onPress={() => openNewTicket("GST")}
            style={styles.actionCard}
            accessibilityRole="button"
          >
            <Text style={styles.actionIcon}>ðŸ§¾</Text>
            <Text style={styles.actionTitle}>GST &amp; Billing</Text>
            <Text style={styles.actionSub}>Invoice support</Text>
          </Pressable>
        </View>

        {/* FAQ */}
        <View style={styles.faqCard}>
          <Text style={styles.sectionTitle}>Warranty &amp; Testing Rules</Text>
          {FAQ_ITEMS.map((item, i) => {
            const expanded = expandedFaq === i;
            return (
              <Pressable
                key={i}
                onPress={() => setExpandedFaq(expanded ? null : i)}
                style={[styles.faqItem, i === 0 && styles.faqItemFirst]}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
              >
                <View style={styles.faqRow}>
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Text style={styles.faqChevron}>{expanded ? "â†‘" : "â†“"}</Text>
                </View>
                {expanded ? (
                  <Text style={styles.faqA}>{item.a}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: getBottomBarPadding(insets.bottom, 12) },
        ]}
      >
        <Pressable
          onPress={() => setShowNewTicket(true)}
          style={styles.primaryBtn}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>ðŸ’¬  Chat with Support</Text>
        </Pressable>
      </View>

      {/* New ticket sheet */}
      {showNewTicket ? (
        <NewTicketSheet
          accessToken={accessToken}
          apiBase={apiBase}
          onCreated={handleTicketCreated}
          onClose={() => setShowNewTicket(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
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
  headerSub: { fontSize: 12, color: COLORS.onSurfaceVariant },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },

  loadingRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    padding: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  loadingText: { fontSize: 13, color: COLORS.onSurfaceVariant },

  // Ticket card
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    gap: 6,
  },
  ticketTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ticketCode: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  ticketTitle: { fontSize: 15, fontWeight: "700", color: COLORS.onSurface },
  ticketMeta: { fontSize: 11, color: COLORS.onSurfaceVariant },
  ticketLatest: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    lineHeight: 17,
  },
  ticketTime: { fontSize: 11, color: COLORS.onSurfaceVariant, marginTop: 2 },
  pickupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 8,
    padding: 8,
  },
  pickupText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.onPrimaryContainer,
    fontWeight: "600",
    lineHeight: 17,
  },
  pickupArrow: { fontSize: 16, color: COLORS.primary },

  // Empty
  emptyTickets: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: COLORS.onSurface },
  emptySub: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 18,
  },

  // Action cards
  grid2: { flexDirection: "row", gap: 12 },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 4,
  },
  actionIcon: { fontSize: 20, marginBottom: 2 },
  actionTitle: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  actionSub: { fontSize: 12, color: COLORS.onSurfaceVariant },

  // FAQ
  faqCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 0,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.onSurface,
    marginBottom: 8,
  },
  faqItem: {
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingVertical: 12,
    gap: 6,
  },
  faqItemFirst: { borderTopWidth: 0 },
  faqRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  faqQ: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.onSurface,
    lineHeight: 18,
  },
  faqChevron: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  faqA: { fontSize: 12, color: COLORS.onSurfaceVariant, lineHeight: 18 },

  bottomBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: "700" },
});
