import {
  deleteImageFromS3Bucket,
  extractS3KeyForBucket,
  getBannerS3Config,
  getBrandS3Config,
  getCategoryS3Config,
  getImageFromS3Bucket,
  getKycS3Config,
  getProductS3Config,
  uploadImageToS3Bucket,
} from "./s3-bucket-storage";

const CATEGORY_PRESETS = new Set(["category", "subcategory"]);
const PRODUCT_PRESETS = new Set(["product"]);
const BRAND_PRESETS = new Set(["brand"]);
const BANNER_PRESETS = new Set(["banner"]);
const KYC_PRESETS = new Set(["kyc", "b2b"]);

export function isCategoryS3Enabled(preset: string): boolean {
  return CATEGORY_PRESETS.has(preset) && getCategoryS3Config() !== null;
}

export function isProductS3Enabled(preset: string): boolean {
  return PRODUCT_PRESETS.has(preset) && getProductS3Config() !== null;
}

export function isBrandS3Enabled(preset: string): boolean {
  return BRAND_PRESETS.has(preset) && getBrandS3Config() !== null;
}

export function isBannerS3Enabled(preset: string): boolean {
  return BANNER_PRESETS.has(preset) && getBannerS3Config() !== null;
}

export function isKycS3Enabled(preset: string): boolean {
  return KYC_PRESETS.has(preset) && getKycS3Config() !== null;
}

export async function uploadCategoryImageToS3(params: {
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset: string;
}): Promise<{ url: string; key: string }> {
  const config = getCategoryS3Config();
  if (!config) {
    throw new Error("AWS S3 category bucket is not configured.");
  }
  return uploadImageToS3Bucket({ config, ...params });
}

export async function uploadProductImageToS3(params: {
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset: string;
}): Promise<{ url: string; key: string }> {
  const config = getProductS3Config();
  if (!config) {
    throw new Error("AWS S3 product bucket is not configured.");
  }
  return uploadImageToS3Bucket({ config, ...params });
}

export async function uploadBrandImageToS3(params: {
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset: string;
}): Promise<{ url: string; key: string }> {
  const config = getBrandS3Config();
  if (!config) {
    throw new Error("AWS S3 brand bucket is not configured.");
  }
  return uploadImageToS3Bucket({ config, ...params });
}

export async function uploadBannerImageToS3(params: {
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset: string;
}): Promise<{ url: string; key: string }> {
  const config = getBannerS3Config();
  if (!config) {
    throw new Error("AWS S3 banner bucket is not configured.");
  }
  return uploadImageToS3Bucket({ config, ...params });
}

export async function uploadKycFileToS3(params: {
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset?: string;
}): Promise<{ url: string; key: string }> {
  const config = getKycS3Config();
  if (!config) {
    throw new Error("AWS S3 KYC bucket is not configured.");
  }
  return uploadImageToS3Bucket({
    config,
    buffer: params.buffer,
    contentType: params.contentType,
    ext: params.ext,
    preset: params.preset || "kyc",
  });
}

export async function getCategoryImageFromS3(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const config = getCategoryS3Config();
  if (!config || !key) return null;
  return getImageFromS3Bucket(config, key);
}

export async function getProductImageFromS3(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const config = getProductS3Config();
  if (!config || !key) return null;
  return getImageFromS3Bucket(config, key);
}

export async function getBrandImageFromS3(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const config = getBrandS3Config();
  if (!config || !key) return null;
  return getImageFromS3Bucket(config, key);
}

export async function getBannerImageFromS3(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const config = getBannerS3Config();
  if (!config || !key) return null;
  return getImageFromS3Bucket(config, key);
}

export async function getKycFileFromS3(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const config = getKycS3Config();
  if (!config || !key) return null;
  return getImageFromS3Bucket(config, key);
}

export function extractCategoryS3Key(mediaUrl: string): string | null {
  return extractS3KeyForBucket(getCategoryS3Config(), mediaUrl);
}

export function extractProductS3Key(mediaUrl: string): string | null {
  const config = getProductS3Config();
  const key = extractS3KeyForBucket(config, mediaUrl);
  if (!key) return null;
  if (mediaUrl.startsWith("/api/media/s3/") && !key.startsWith("product/")) {
    return null;
  }
  return key;
}

export function extractBrandS3Key(mediaUrl: string): string | null {
  const config = getBrandS3Config();
  const key = extractS3KeyForBucket(config, mediaUrl);
  if (!key) return null;
  if (mediaUrl.startsWith("/api/media/s3/") && !key.startsWith("brand/")) {
    return null;
  }
  return key;
}

export function extractBannerS3Key(mediaUrl: string): string | null {
  const config = getBannerS3Config();
  const key = extractS3KeyForBucket(config, mediaUrl);
  if (!key) return null;
  if (mediaUrl.startsWith("/api/media/s3/") && !key.startsWith("banner/")) {
    return null;
  }
  return key;
}

export function extractKycS3Key(mediaUrl: string): string | null {
  const config = getKycS3Config();
  const key = extractS3KeyForBucket(config, mediaUrl);
  if (!key) return null;
  if (
    mediaUrl.startsWith("/api/media/s3/") &&
    !key.startsWith("kyc/") &&
    !key.startsWith("b2b/")
  ) {
    return null;
  }
  return key;
}

export async function deleteCategoryImageFromS3(
  mediaUrl: string
): Promise<boolean> {
  const config = getCategoryS3Config();
  const key = extractCategoryS3Key(mediaUrl);
  if (!config || !key) return false;
  return deleteImageFromS3Bucket(config, key);
}

export async function deleteProductImageFromS3(
  mediaUrl: string
): Promise<boolean> {
  const config = getProductS3Config();
  const key = extractProductS3Key(mediaUrl);
  if (!config || !key) return false;
  return deleteImageFromS3Bucket(config, key);
}

export async function deleteBrandImageFromS3(
  mediaUrl: string
): Promise<boolean> {
  const config = getBrandS3Config();
  const key = extractBrandS3Key(mediaUrl);
  if (!config || !key) return false;
  return deleteImageFromS3Bucket(config, key);
}

export async function deleteBannerImageFromS3(
  mediaUrl: string
): Promise<boolean> {
  const config = getBannerS3Config();
  const key = extractBannerS3Key(mediaUrl);
  if (!config || !key) return false;
  return deleteImageFromS3Bucket(config, key);
}

export async function deleteKycFileFromS3(
  mediaUrl: string
): Promise<boolean> {
  const config = getKycS3Config();
  const key = extractKycS3Key(mediaUrl);
  if (!config || !key) return false;
  return deleteImageFromS3Bucket(config, key);
}
