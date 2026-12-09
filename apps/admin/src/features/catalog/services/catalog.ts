import { z } from "zod";
import type { CustomerType } from "@prisma/client";

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function skuSegment(raw: string | undefined, fallback: string, len = 3): string {
  const cleaned = (raw ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!cleaned) return fallback;
  return cleaned.slice(0, len).padEnd(len, "X").slice(0, len);
}

export function generateSkuCode(options?: {
  brandName?: string;
  categoryName?: string;
  productName?: string;
}): string {
  const brandPart = skuSegment(options?.brandName, "VRS", 3);
  const catPart = skuSegment(options?.categoryName, "PRT", 3);
  const prodPart = skuSegment(options?.productName, "", 3);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return prodPart
    ? `VR-${brandPart}-${catPart}-${prodPart}-${suffix}`
    : `VR-${brandPart}-${catPart}-${suffix}`;
}

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required"),
  parentId: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
});

export const categoryUpdateSchema = z.object({
  id: z.string().trim().min(1, "Category id is required"),
  name: z.string().trim().min(2).optional(),
  parentId: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const brandCreateSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required"),
  isFeatured: z.boolean().default(false),
  logoUrl: z.string().trim().max(750000).optional().nullable(),
});

export const brandUpdateSchema = z.object({
  id: z.string().trim().min(1, "Brand id is required"),
  name: z.string().trim().min(2).optional(),
  logoUrl: z.string().trim().max(750000).optional().nullable(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const mobileBrandCreateSchema = z.object({
  name: z.string().trim().min(2, "Mobile brand name is required"),
});

export const mobileModelCreateSchema = z.object({
  mobileBrandId: z.string().trim().min(1, "Mobile brand is required"),
  name: z.string().trim().min(1, "Mobile model name is required"),
  modelCode: z.string().trim().optional().nullable(),
});

export const productCreateSchema = z
  .object({
    name: z.string().trim().min(2, "Product name is required"),
    sku: z.string().trim().min(2, "SKU is required").toUpperCase(),
    description: z.string().trim().optional().nullable(),
    categoryId: z.string().trim().min(1, "Category is required"),
    brandId: z.string().trim().min(1, "Brand is required"),
    retailPrice: z.number().positive("Retail price must be greater than 0"),
    wholesalePrice: z.number().positive("Wholesale price must be greater than 0"),
    mrp: z.number().positive().optional().nullable(),
    taxRate: z.number().min(0).max(100).default(18),
    minOrderQtyB2B: z.number().int().min(1).default(1),
    initialStock: z.number().int().min(0).default(0),
    lowStockThreshold: z.number().int().min(0).default(5),
    isBestSeller: z.boolean().default(false),
    isNewArrival: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    imageUrl: z.string().trim().optional().nullable(),
    imageUrls: z.array(z.string().trim().min(1)).optional().default([]),
    compatibleModelIds: z.array(z.string()).default([]),
    specifications: z.record(z.string(), z.string()).optional().nullable(),
  })
  .refine((data) => data.wholesalePrice <= data.retailPrice, {
    message: "Wholesale price cannot exceed retail price",
    path: ["wholesalePrice"],
  });

/**
 * PRD §2.3 & §19: Never expose wholesalePrice unless customerType === "APPROVED_B2B".
 */
export function filterWholesalePriceForCustomer(
  wholesalePrice: number,
  customerType: CustomerType | null
): number | undefined {
  if (customerType === "APPROVED_B2B") {
    return wholesalePrice;
  }
  return undefined;
}
