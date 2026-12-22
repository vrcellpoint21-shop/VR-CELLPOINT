import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  getBannerImageFromS3,
  getBrandImageFromS3,
  getCategoryImageFromS3,
  getKycFileFromS3,
  getProductImageFromS3,
} from "@/shared/media/s3-category-storage";

const UPLOAD_ROOT =
  process.env.UPLOAD_STORAGE_DIR ||
  path.join(process.cwd(), "storage", "uploads");

const EXT_TO_MIME: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    const relPath = (segments ?? []).join("/");
    const normalized = path.posix
      .normalize(relPath.replace(/\\/g, "/"))
      .replace(/^\/+/, "");
    if (!normalized || normalized.startsWith("..") || normalized.includes("../")) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    if (normalized.startsWith("s3/")) {
      const s3Key = normalized.slice("s3/".length);
      const s3Object =
        s3Key.startsWith("kyc/") || s3Key.startsWith("b2b/")
          ? await getKycFileFromS3(s3Key)
          : s3Key.startsWith("banner/")
            ? await getBannerImageFromS3(s3Key)
            : s3Key.startsWith("brand/")
              ? await getBrandImageFromS3(s3Key)
              : s3Key.startsWith("product/")
                ? await getProductImageFromS3(s3Key)
                : await getCategoryImageFromS3(s3Key);
      if (!s3Object) {
        return NextResponse.json({ error: "Image not found" }, { status: 404 });
      }
      return new NextResponse(Buffer.from(s3Object.data), {
        status: 200,
        headers: {
          "Content-Type": s3Object.contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    const fullPath = path.resolve(UPLOAD_ROOT, normalized);
    const rootResolved = path.resolve(UPLOAD_ROOT);
    if (!fullPath.startsWith(rootResolved + path.sep)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const ext = path.extname(fullPath).toLowerCase();
    const mimeType = EXT_TO_MIME[ext];
    if (!mimeType) {
      return NextResponse.json({ error: "Unsupported file" }, { status: 404 });
    }

    const data = await fs.readFile(fullPath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
