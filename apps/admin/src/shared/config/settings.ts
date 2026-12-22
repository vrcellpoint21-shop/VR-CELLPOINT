import { z } from "zod";

export const appSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required"),
  supportEmail: z.string().trim().email("Valid support email is required"),
  supportPhone: z.string().trim().regex(/^\d{10}$/, "10-digit support phone is required"),
  freeShippingThreshold: z.number().min(0),
  flatShippingCharge: z.number().min(0),
  requireOtpOnRegister: z.boolean(),
  cashfreeEnv: z.enum(["SANDBOX", "PRODUCTION"]).default("SANDBOX"),
  smtpHost: z.string().trim().default(""),
  smsProvider: z.string().trim().default("MSG91 / Mock OTP"),
  returnPolicyTerms: z
    .string()
    .trim()
    .min(10, "Return & Refund Policy is required")
    .default(
      "Damaged, defective, or incorrect items may be returned or replaced within 7 days of delivery, subject to inspection in original packaging. Approved refunds are processed within 3–5 business days."
    ),
  warehouses: z.array(z.string().trim().min(1)).default([]),
});

export type AppSettingsConfig = z.infer<typeof appSettingsSchema>;

export const DEFAULT_APP_SETTINGS: AppSettingsConfig = {
  storeName: "VR Mall",
  supportEmail: "support@vrmall.com",
  supportPhone: "9177371423",
  freeShippingThreshold: 1999,
  flatShippingCharge: 79,
  requireOtpOnRegister: false,
  cashfreeEnv: "SANDBOX",
  smtpHost: "",
  smsProvider: "MSG91 / Mock OTP",
  returnPolicyTerms:
    "Damaged, defective, or incorrect items may be returned or replaced within 7 days of delivery, subject to inspection in original packaging. Approved refunds are processed within 3–5 business days.",
  warehouses: [],
};
