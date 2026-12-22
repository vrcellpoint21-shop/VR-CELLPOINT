import crypto from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export interface S3BucketConfig {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

function createS3Client(config: S3BucketConfig) {
  return new S3Client({
    region: config.region,
    followRegionRedirects: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export function getCategoryS3Config(): S3BucketConfig | null {
  const region = process.env.AWS_REGION?.trim() || "us-east-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.AWS_S3_CATEGORY_BUCKET?.trim() || "";
  if (!accessKeyId || !secretAccessKey || !bucket) return null;
  return { region, accessKeyId, secretAccessKey, bucket };
}

export function getProductS3Config(): S3BucketConfig | null {
  const region =
    process.env.AWS_S3_PRODUCT_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    "ap-south-1";
  const accessKeyId = process.env.AWS_S3_PRODUCT_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey =
    process.env.AWS_S3_PRODUCT_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.AWS_S3_PRODUCT_BUCKET?.trim() || "";
  if (!accessKeyId || !secretAccessKey || !bucket) return null;
  return { region, accessKeyId, secretAccessKey, bucket };
}

export function getBrandS3Config(): S3BucketConfig | null {
  const region =
    process.env.AWS_S3_BRAND_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    "ap-south-1";
  const accessKeyId = process.env.AWS_S3_BRAND_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey =
    process.env.AWS_S3_BRAND_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.AWS_S3_BRAND_BUCKET?.trim() || "";
  if (!accessKeyId || !secretAccessKey || !bucket) return null;
  return { region, accessKeyId, secretAccessKey, bucket };
}

export function getBannerS3Config(): S3BucketConfig | null {
  const region =
    process.env.AWS_S3_BANNER_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    "ap-south-1";
  const accessKeyId = process.env.AWS_S3_BANNER_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey =
    process.env.AWS_S3_BANNER_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.AWS_S3_BANNER_BUCKET?.trim() || "";
  if (!accessKeyId || !secretAccessKey || !bucket) return null;
  return { region, accessKeyId, secretAccessKey, bucket };
}

export function getKycS3Config(): S3BucketConfig | null {
  const region =
    process.env.AWS_S3_KYC_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    "ap-south-1";
  const accessKeyId = process.env.AWS_S3_KYC_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey =
    process.env.AWS_S3_KYC_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.AWS_S3_KYC_BUCKET?.trim() || "";
  if (!accessKeyId || !secretAccessKey || !bucket) return null;
  return { region, accessKeyId, secretAccessKey, bucket };
}

export async function uploadImageToS3Bucket(params: {
  config: S3BucketConfig;
  buffer: Buffer;
  contentType: string;
  ext: string;
  preset: string;
}): Promise<{ url: string; key: string }> {
  const key = `${params.preset}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${params.ext}`;
  const client = createS3Client(params.config);

  await client.send(
    new PutObjectCommand({
      Bucket: params.config.bucket,
      Key: key,
      Body: params.buffer,
      ContentType: params.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return { url: `/api/media/s3/${key}`, key };
}

export async function getImageFromS3Bucket(
  config: S3BucketConfig,
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  if (!key) return null;
  const client = createS3Client(config);
  const result = await client.send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
    })
  );
  if (!result.Body) return null;

  const data = await result.Body.transformToByteArray();
  const contentType = result.ContentType || "image/webp";
  return { data, contentType };
}

export function extractS3KeyForBucket(
  config: S3BucketConfig | null,
  mediaUrl: string
): string | null {
  if (mediaUrl.startsWith("/api/media/s3/")) {
    const key = mediaUrl.slice("/api/media/s3/".length);
    return key || null;
  }
  if (!config) return null;

  const prefixes = [
    `https://${config.bucket}.s3.${config.region}.amazonaws.com/`,
    `https://${config.bucket}.s3.amazonaws.com/`,
  ];
  for (const prefix of prefixes) {
    if (mediaUrl.startsWith(prefix)) {
      const key = mediaUrl.slice(prefix.length);
      return key || null;
    }
  }
  return null;
}

export async function deleteImageFromS3Bucket(
  config: S3BucketConfig,
  key: string
): Promise<boolean> {
  if (!key) return false;
  const client = createS3Client(config);
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    })
  );
  return true;
}
