import { Alert, Linking } from "react-native";
import { CustomerType, canViewWholesalePrice } from "../../features/auth/services/auth";
import { HomeProductCard, formatINR, getApplicablePrice } from "../../features/home/services/home";

export function formatWhatsAppPhone(rawPhone?: string): string {
  const digits = (rawPhone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11) return digits;
  return "919177371423";
}

export function buildB2BProductWhatsAppMessage(
  product: HomeProductCard,
  customerType: CustomerType,
  businessName?: string
): string {
  const price = getApplicablePrice(product, customerType);
  const lines = [
    "Hello Admin,",
    businessName
      ? `I am ${businessName} (B2B Partner).`
      : "I have a B2B enquiry.",
    "I have a question before buying this product:",
    `⬢ Product: ${product.name}`,
    `⬢ Product ID: ${product.id}`,
    `⬢ Brand: ${product.brand}`,
    `⬢ Category: ${product.category}`,
    `⬢ Price: ${formatINR(price)}`,
    "Please share availability / bulk details.",
  ];
  return lines.join("\n");
}

export async function openB2BProductWhatsApp(params: {
  product: HomeProductCard;
  customerType: CustomerType;
  supportPhone?: string;
  businessName?: string;
}): Promise<void> {
  if (!canViewWholesalePrice(params.customerType)) return;
  const waNumber = formatWhatsAppPhone(params.supportPhone);
  const message = buildB2BProductWhatsAppMessage(
    params.product,
    params.customerType,
    params.businessName
  );
  const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      "WhatsApp Unavailable",
      "Could not open WhatsApp on this device. Please contact Admin at +" + waNumber
    );
  }
}
