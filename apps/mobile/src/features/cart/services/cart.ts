import { CustomerType } from "../../auth/services/auth";
import { HomeProductCard, getApplicablePrice } from "../../home/services/home";

export interface CartItem {
  product: HomeProductCard;
  quantity: number;
}

export interface DeliveryAddress {
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface CheckoutTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
}

export interface OrderStatusHistoryItem {
  status: string;
  note?: string | null;
  createdAt: string;
}

export interface OrderReturnSummary {
  returnNumber: string;
  status: string;
  reason: string;
  refundAmount: number;
  createdAt: string;
}

export interface OrderRefundSummary {
  refundId: string;
  amount: number;
  status: string;
  reason: string;
  createdAt: string;
}

export interface OrderConfirmationSummary {
  orderNumber: string;
  status?: string;
  paymentStatus: string;
  paymentMethod: string;
  itemCount: number;
  totals: CheckoutTotals;
  shippingAddress: DeliveryAddress;
  previewImageUrl?: string;
  previewTitle?: string;
  previewSku?: string;
  createdAt?: string;
  statusHistory?: OrderStatusHistoryItem[];
  returnSummary?: OrderReturnSummary;
  refundSummary?: OrderRefundSummary;
}

export function calculateCartTotals(params: {
  items: CartItem[];
  customerType: CustomerType;
  discountAmount?: number;
}): CheckoutTotals {
  const subtotal = params.items.reduce((sum, item) => {
    const unitPrice = getApplicablePrice(item.product, params.customerType);
    return sum + unitPrice * item.quantity;
  }, 0);

  const discountAmount = Math.min(
    subtotal,
    Math.max(0, params.discountAmount ?? 0)
  );
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(taxable * 0.18);
  const shippingCharge = taxable === 0 || taxable >= 1999 ? 0 : 79;
  const totalAmount = taxable + taxAmount + shippingCharge;

  return {
    subtotal: Math.round(subtotal),
    discountAmount: Math.round(discountAmount),
    taxAmount,
    shippingCharge,
    totalAmount: Math.round(totalAmount),
  };
}

export function validateDeliveryAddress(address: DeliveryAddress): {
  valid: boolean;
  error?: string;
} {
  if (!address.recipientName.trim()) {
    return { valid: false, error: "Recipient name is required." };
  }
  if (!/^\d{10}$/.test(address.phone.trim())) {
    return { valid: false, error: "Enter a valid 10-digit mobile number." };
  }
  if (!address.line1.trim() || address.line1.trim().length < 4) {
    return { valid: false, error: "Enter street / shop address." };
  }
  if (!address.city.trim() || !address.state.trim()) {
    return { valid: false, error: "City and state are required." };
  }
  if (!/^\d{6}$/.test(address.postalCode.trim())) {
    return { valid: false, error: "Enter a valid 6-digit PIN code." };
  }
  return { valid: true };
}
