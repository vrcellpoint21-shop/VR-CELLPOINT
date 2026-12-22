import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/shared/security/admin-guard";
import {
  deleteBannerImageFromS3,
  deleteBrandImageFromS3,
  deleteCategoryImageFromS3,
  deleteKycFileFromS3,
  deleteProductImageFromS3,
  extractBannerS3Key,
  extractBrandS3Key,
  extractCategoryS3Key,
  extractKycS3Key,
  extractProductS3Key,
  isBannerS3Enabled,
  isBrandS3Enabled,
  isCategoryS3Enabled,
  isKycS3Enabled,
  isProductS3Enabled,
  uploadBannerImageToS3,
  uploadBrandImageToS3,
  uploadCategoryImageToS3,
  uploadKycFileToS3,
  uploadProductImageToS3,
} from "@/shared/media/s3-category-storage";

const UPLOAD_ROOT =
  process.env.UPLOAD_STORAGE_DIR ||
  path.join(process.cwd(), "storage", "uploads");

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
};

const MAX_COMPRESSED_BYTES = 10 * 1024 * 1024; // 10 MB safety cap after client compression

function sanitizePreset(raw: string | null): string {
  const cleaned = (raw ?? "general").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return cleaned || "general";
}

function resolveSafeUploadPath(relativePath: string): string | null {
  const normalized = path.posix
    .normalize(relativePath.replace(/\\/g, "/"))
    .replace(/^\/+/, "");
  if (!normalized || normalized.startsWith("..") || normalized.includes("../")) {
    return null;
  }
  const fullPath = path.resolve(UPLOAD_ROOT, normalized);
  const rootResolved = path.resolve(UPLOAD_ROOT);
  if (!fullPath.startsWith(rootResolved + path.sep)) {
    return null;
  }
  return fullPath;
}

export async function POST(request: Request) {
  const guard = await requireAdminSession();
  if (!guard.ok) return guard.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TO_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported format. Allowed: JPG, JPEG, PNG, WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_COMPRESSED_BYTES) {
      return NextResponse.json(
        { error: "Compressed image must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const preset = sanitizePreset(
      typeof formData.get("preset") === "string"
        ? (formData.get("preset") as string)
        : "general"
    );

    const buffer = Buffer.from(await file.arrayBuffer());

    // Store B2B KYC documents in the dedicated KYC S3 bucket when configured
    if (isKycS3Enabled(preset)) {
      const s3Result = await uploadKycFileToS3({
        buffer,
        contentType: file.type,
        ext,
        preset,
      });
      return NextResponse.json(
        {
          url: s3Result.url,
          path: s3Result.key,
          sizeBytes: buffer.length,
          mimeType: file.type,
        },
        { status: 201 }
      );
    }

    // Store banner images in the dedicated banner S3 bucket when configured
    if (isBannerS3Enabled(preset)) {
      const s3Result = await uploadBannerImageToS3({
        buffer,
        contentType: file.type,
        ext,
        preset,
      });
      return NextResponse.json(
        {
          url: s3Result.url,
          path: s3Result.key,
          sizeBytes: buffer.length,
          mimeType: file.type,
        },
        { status: 201 }
      );
    }

    // Store brand images in the dedicated brand S3 bucket when configured
    if (isBrandS3Enabled(preset)) {
      const s3Result = await uploadBrandImageToS3({
        buffer,
        contentType: file.type,
        ext,
        preset,
      });
      return NextResponse.json(
        {
          url: s3Result.url,
          path: s3Result.key,
          sizeBytes: buffer.length,
          mimeType: file.type,
        },
        { status: 201 }
      );
    }

    // Store product images in the dedicated product S3 bucket when configured
    if (isProductS3Enabled(preset)) {
      const s3Result = await uploadProductImageToS3({
        buffer,
        contentType: file.type,
        ext,
        preset,
      });
      return NextResponse.json(
        {
          url: s3Result.url,
          path: s3Result.key,
          sizeBytes: buffer.length,
          mimeType: file.type,
          storage: "s3",
        },
        { status: 201 }
      );
    }

    // Store category & subcategory images in the dedicated S3 bucket when configured
    if (isCategoryS3Enabled(preset)) {
      const s3Result = await uploadCategoryImageToS3({
        buffer,
        contentType: file.type,
        ext,
        preset,
      });
      return NextResponse.json(
        {
          url: s3Result.url,
          path: s3Result.key,
          sizeBytes: buffer.length,
          mimeType: file.type,
          storage: "s3",
        },
        { status: 201 }
      );
    }

    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const relPath = `${preset}/${fileName}`;
    const targetPath = resolveSafeUploadPath(relPath);
    if (!targetPath) {
      return NextResponse.json({ error: "Invalid upload path." }, { status: 400 });
    }

    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);

    return NextResponse.json(
      {
        url: `/api/media/${relPath}`,
        path: relPath,
        sizeBytes: buffer.length,
        mimeType: file.type,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Media upload error:", error);
    return NextResponse.json(
      { error: "Failed to store uploaded image." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminSession();
  if (!guard.ok) return guard.response;

  try {
    const url = new URL(request.url);
    const mediaUrl = url.searchParams.get("url") ?? "";
    if (extractKycS3Key(mediaUrl)) {
      const deleted = await deleteKycFileFromS3(mediaUrl).catch(() => false);
      return NextResponse.json({ deleted });
    }
    if (extractBannerS3Key(mediaUrl)) {
      const deleted = await deleteBannerImageFromS3(mediaUrl).catch(() => false);
      return NextResponse.json({ deleted });
    }
    if (extractBrandS3Key(mediaUrl)) {
      const deleted = await deleteBrandImageFromS3(mediaUrl).catch(() => false);
      return NextResponse.json({ deleted });
    }
    if (extractProductS3Key(mediaUrl)) {
      const deleted = await deleteProductImageFromS3(mediaUrl).catch(() => false);
      return NextResponse.json({ deleted });
    }
    if (extractCategoryS3Key(mediaUrl)) {
      const deleted = await deleteCategoryImageFromS3(mediaUrl).catch(() => false);
      return NextResponse.json({ deleted });
    }
    if (!mediaUrl.startsWith("/api/media/")) {
      return NextResponse.json({ deleted: false });
    }
    const relPath = mediaUrl.slice("/api/media/".length);
    const targetPath = resolveSafeUploadPath(relPath);
    if (!targetPath) {
      return NextResponse.json({ error: "Invalid path." }, { status: 400 });
    }
    await fs.unlink(targetPath).catch(() => undefined);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Media delete error:", error);
    return NextResponse.json(
      { error: "Failed to remove image file." },
      { status: 500 }
    );
  }
}
