export type ImageGuidelinePresetKey =
  | "banner"
  | "mobile_banner"
  | "product"
  | "category"
  | "brand"
  | "subcategory"
  | "promo"
  | "profile";

export interface ImageGuidelineSpec {
  key: ImageGuidelinePresetKey;
  label: string;
  width: number;
  height: number;
  aspectRatio: string;
  formats: string;
  maxSizeMb: number;
  recommendedQuality: string;
}

export const IMAGE_GUIDELINES: Record<ImageGuidelinePresetKey, ImageGuidelineSpec> = {
  banner: {
    key: "banner",
    label: "Banner Image",
    width: 1920,
    height: 920,
    aspectRatio: "1920:920 (~2:1)",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  mobile_banner: {
    key: "mobile_banner",
    label: "Mobile Banner",
    width: 750,
    height: 900,
    aspectRatio: "5:6",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  product: {
    key: "product",
    label: "Product Image",
    width: 1000,
    height: 1000,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  category: {
    key: "category",
    label: "Category Image",
    width: 500,
    height: 500,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  brand: {
    key: "brand",
    label: "Brand Logo",
    width: 500,
    height: 500,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  subcategory: {
    key: "subcategory",
    label: "Subcategory Image",
    width: 500,
    height: 500,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  promo: {
    key: "promo",
    label: "Promotional Image",
    width: 1200,
    height: 1200,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
  profile: {
    key: "profile",
    label: "Profile Image",
    width: 500,
    height: 500,
    aspectRatio: "1:1",
    formats: "JPG, JPEG, PNG, WebP",
    maxSizeMb: 2,
    recommendedQuality: "80% HD WebP",
  },
};

export function resolveImageGuideline(
  guideline?: ImageGuidelinePresetKey | ImageGuidelineSpec,
  previewAspect: "square" | "banner" = "square"
): ImageGuidelineSpec {
  if (!guideline) {
    return previewAspect === "banner"
      ? IMAGE_GUIDELINES.banner
      : IMAGE_GUIDELINES.product;
  }
  if (typeof guideline === "string") {
    return IMAGE_GUIDELINES[guideline];
  }
  return guideline;
}
