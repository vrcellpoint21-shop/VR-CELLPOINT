import { z } from "zod";

export const appSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required"),
  supportEmail: z.string().trim().email("Valid support email is required"),
  supportPhone: z.string().trim().regex(/^\d{10}$/, "10-digit support phone is required"),
  defaultGstPercent: z.number().min(0).max(28),
  freeShippingThreshold: z.number().min(0),
  flatShippingCharge: z.number().min(0),
  requireOtpOnRegister: z.boolean(),
  cashfreeEnv: z.enum(["SANDBOX", "PRODUCTION"]).default("SANDBOX"),
  smtpHost: z.string().trim().default(""),
  smsProvider: z.string().trim().default("MSG91 / Mock OTP"),
  returnWindowDays: z.number().int().min(0).max(90).default(7),
  warrantyTerms: z
    .string()
    .trim()
    .default(
      "90-day replacement warranty against manufacturing defects; physical or flex damage excluded."
    ),
});

export type AppSettingsConfig = z.infer<typeof appSettingsSchema>;

export const DEFAULT_APP_SETTINGS: AppSettingsConfig = {
  storeName: "VRCELL POINT",
  supportEmail: "support@vrcellpoint.com",
  supportPhone: "9876543210",
  defaultGstPercent: 18,
  freeShippingThreshold: 1999,
  flatShippingCharge: 79,
  requireOtpOnRegister: false,
  cashfreeEnv: "SANDBOX",
  smtpHost: "",
  smsProvider: "MSG91 / Mock OTP",
  returnWindowDays: 7,
  warrantyTerms:
    "90-day replacement warranty against manufacturing defects; physical or flex damage excluded.",
};
