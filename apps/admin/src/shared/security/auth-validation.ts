import { z } from "zod";

export const customerRegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  email: z
    .string()
    .trim()
    .email("Valid email address is required")
    .toLowerCase()
    .optional(),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "10-digit mobile number is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  otpVerifiedToken: z.string().min(10, "Mobile OTP verification is required"),
  accountType: z.enum(["B2C", "B2B"]).default("B2C"),
  addressDetails: z
    .object({
      postalCode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit pincode is required"),
      city: z.string().trim().min(2, "City / Town is required"),
      state: z.string().trim().min(2, "State is required"),
      district: z.string().trim().optional(),
      line1: z.string().trim().min(5, "Complete address is required").max(250),
    })
    .optional(),
  b2bDetails: z
    .object({
      businessName: z.string().trim().min(2),
      ownerName: z.string().trim().min(2),
      contactNumber: z.string().trim().regex(/^\d{10}$/),
      email: z.string().trim().email().toLowerCase(),
      businessType: z.string().trim().min(2),
      gstNumber: z.string().trim().optional().nullable(),
      panNumber: z.string().trim().optional().nullable(),
      businessAddress: z.string().trim().min(6),
    })
    .optional(),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile number is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  loginScope: z.enum(["B2C", "B2B"]).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, "Refresh token is required"),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Valid admin email is required").toLowerCase(),
  password: z.string().min(6, "Password is required"),
});
