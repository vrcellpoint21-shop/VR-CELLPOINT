import { z } from "zod";
import type { CustomerType } from "@prisma/client";

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const SPARE_PART_TAIL_WORDS = new Set([
  "oled",
  "amoled",
  "lcd",
  "incell",
  "tft",
  "display",
  "displays",
  "combo",
  "combos",
  "touch",
  "screen",
  "screens",
  "digitizer",
  "glass",
  "original",
  "oem",
  "compatible",
  "premium",
  "battery",
  "batteries",
  "charging",
  "charger",
  "chargers",
  "cable",
  "cables",
  "flex",
  "connector",
  "connectors",
  "sub-board",
  "subboard",
  "board",
  "pcb",
  "camera",
  "cameras",
  "front",
  "rear",
  "module",
  "lens",
  "speaker",
  "earpiece",
  "loudspeaker",
  "ringer",
  "mic",
  "microphone",
  "back",
  "panel",
  "housing",
  "frame",
  "middle",
  "sim",
  "tray",
  "button",
  "buttons",
  "power",
  "volume",
  "fingerprint",
  "sensor",
  "antenna",
  "ic",
  "cover",
  "protector",
  "adapter",
  "kit",
]);

/**
 * Extracts a mobile model name from a spare-part product title
 * (e.g. "Samsung A34 5G OLED Display Combo" -> "A34 5G").
 */
export function extractModelFromProductName(
  productName: string,
  brandName?: string
): string {
  const raw = productName.trim();
  if (!raw) return "";

  let tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "";

  if (brandName && brandName.trim()) {
    const brandTokens = brandName.trim().toLowerCase().split(/\s+/);
    let idx = 0;
    while (
      idx < brandTokens.length &&
      idx < tokens.length &&
      tokens[idx].toLowerCase() === brandTokens[idx]
    ) {
      idx += 1;
    }
    if (idx > 0 && idx < tokens.length) {
      tokens = tokens.slice(idx);
    }
  }

  // Stop before the first spare-part / component keyword (after keeping at least 1 token)
  const modelTokens: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const clean = tokens[i].toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (i > 0 && SPARE_PART_TAIL_WORDS.has(clean)) {
      break;
    }
    if (i === 0 && SPARE_PART_TAIL_WORDS.has(clean)) {
      return "";
    }
    modelTokens.push(tokens[i]);
  }

  return modelTokens.join(" ").trim();
}

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required"),
  code: z.string().trim().max(40).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  parentId: z.string().trim().optional().nullable(),
  brandId: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  bannerUrl: z.string().trim().optional().nullable(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  showInB2C: z.boolean().default(true),
  showInB2B: z.boolean().default(true),
});

export const categoryUpdateSchema = z.object({
  id: z.string().trim().min(1, "Category id is required"),
  name: z.string().trim().min(2).optional(),
  code: z.string().trim().max(40).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  parentId: z.string().trim().optional().nullable(),
  brandId: z.string().trim().optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  bannerUrl: z.string().trim().optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  showInB2C: z.boolean().optional(),
  showInB2B: z.boolean().optional(),
});

export const brandCreateSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required"),
  brandType: z.enum(["OEM", "Aftermarket"]).default("OEM"),
  description: z.string().trim().max(500).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  logoUrl: z.string().trim().max(750000).optional().nullable(),
  mobileImageUrl: z.string().trim().max(750000).optional().nullable(),
  showOnHome: z.boolean().optional(),
});

export const brandUpdateSchema = z.object({
  id: z.string().trim().min(1, "Brand id is required"),
  name: z.string().trim().min(2).optional(),
  brandType: z.enum(["OEM", "Aftermarket"]).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  logoUrl: z.string().trim().max(750000).optional().nullable(),
  mobileImageUrl: z.string().trim().max(750000).optional().nullable(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  showOnHome: z.boolean().optional(),
});

export const mobileBrandCreateSchema = z.object({
  name: z.string().trim().min(2, "Mobile brand name is required"),
  logoUrl: z.string().trim().max(750000).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const mobileModelCreateSchema = z.object({
  mobileBrandId: z.string().trim().min(1, "Mobile brand is required"),
  name: z.string().trim().min(1, "Model name is required"),
  isActive: z.boolean().default(true),
});

export const productCreateSchema = z
  .object({
    name: z.string().trim().min(2, "Product name is required"),
    description: z.string().trim().optional().nullable(),
    categoryId: z.string().trim().min(1, "Category is required"),
    brandId: z.string().trim().min(1, "Brand is required"),
    retailPrice: z.number().positive("Retail price must be greater than 0"),
    wholesalePrice: z.number().positive("Wholesale price must be greater than 0"),
    mrp: z.number().positive().optional().nullable(),
    taxRate: z.number().min(0, "GST % must be 0 or more").max(100, "GST % cannot exceed 100"),
    minOrderQtyB2B: z.number().int().min(1).default(1),
    initialStock: z.number().int().min(0).default(0),
    lowStockThreshold: z.number().int().min(0).default(5),
    warehouseLocation: z.string().trim().optional().nullable(),
    isBestSeller: z.boolean().default(false),
    isNewArrival: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    imageUrl: z.string().trim().optional().nullable(),
    imageUrls: z.array(z.string().trim().min(1)).optional().default([]),
    specifications: z.record(z.string(), z.unknown()).optional().nullable(),
  })
  .refine((data) => data.wholesalePrice <= data.retailPrice, {
    message: "Wholesale price cannot exceed retail price",
    path: ["wholesalePrice"],
  })
  .refine(
    (data) => data.mrp === undefined || data.mrp === null || data.mrp >= data.retailPrice,
    {
      message: "MRP cannot be lower than B2C retail selling price",
      path: ["mrp"],
    }
  );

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
