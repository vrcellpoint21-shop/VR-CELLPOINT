import { ImageGuidelineSpec } from "./image-guidelines";

const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export interface CompressedUploadResult {
  url: string;
  path: string;
  originalBytes: number;
  compressedBytes: number;
  compressionPercent: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function computeCompressionPercent(
  originalBytes: number,
  compressedBytes: number
): number {
  if (originalBytes <= 0 || compressedBytes >= originalBytes) return 0;
  return Math.round(((originalBytes - compressedBytes) / originalBytes) * 100);
}

export function validateImageFile(
  file: File,
  maxSourceMb: number = 1024
): string | null {
  if (!SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return `"${file.name}" must be JPG, JPEG, PNG, or WebP.`;
  }
  if (file.size > maxSourceMb * 1024 * 1024) {
    return `"${file.name}" exceeds the ${maxSourceMb} MB limit.`;
  }
  return null;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function decodeImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Invalid or unsupported image file."));
    };
    img.src = objectUrl;
  });
}

/**
 * Decodes large source images safely without base64 bloat, resizes to the
 * preset's display bounds while preserving aspect ratio & transparency,
 * strips metadata via canvas re-encode, and adaptively compresses to WebP.
 */
export async function compressImageToBlob(
  file: File,
  spec: ImageGuidelineSpec,
  targetKb: number = spec.key === "banner" ? 280 : 180
): Promise<{
  blob: Blob;
  mimeType: string;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
}> {
  const decoded = await decodeImageSource(file);
  try {
    const { source, width: originalWidth, height: originalHeight } = decoded;
    const maxW = spec.key === "banner" ? 1920 : spec.width;
    const maxH = spec.key === "banner" ? 1080 : spec.height;
    const scale = Math.min(
      1,
      maxW / Math.max(1, originalWidth),
      maxH / Math.max(1, originalHeight)
    );
    const outputWidth = Math.max(1, Math.round(originalWidth * scale));
    const outputHeight = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        blob: file,
        mimeType: file.type || "image/png",
        originalWidth,
        originalHeight,
        outputWidth,
        outputHeight,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, outputWidth, outputHeight);

    const qualities = [0.86, 0.8, 0.74];
    let bestBlob = await canvasToBlob(canvas, "image/webp", qualities[0]);
    let chosenMime = "image/webp";

    if (!bestBlob || bestBlob.type !== "image/webp") {
      chosenMime = file.type === "image/png" ? "image/png" : "image/jpeg";
      bestBlob = await canvasToBlob(canvas, chosenMime, qualities[0]);
    } else {
      for (let i = 1; i < qualities.length; i++) {
        if (bestBlob.size <= targetKb * 1024) break;
        const candidate = await canvasToBlob(canvas, "image/webp", qualities[i]);
        if (candidate && candidate.type === "image/webp") {
          bestBlob = candidate;
        }
      }
    }

    const finalBlob = bestBlob ?? file;
    return {
      blob: finalBlob,
      mimeType: finalBlob.type || chosenMime,
      originalWidth,
      originalHeight,
      outputWidth,
      outputHeight,
    };
  } finally {
    decoded.cleanup();
  }
}

export async function compressAndUploadImage(params: {
  file: File;
  spec: ImageGuidelineSpec;
  maxSourceMb?: number;
  targetKb?: number;
  onProgress?: (percent: number) => void;
}): Promise<CompressedUploadResult> {
  const { file, spec, maxSourceMb = 1024, targetKb, onProgress } = params;
  const validationError = validateImageFile(file, maxSourceMb);
  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(10);
  const compressed = await compressImageToBlob(file, spec, targetKb);
  onProgress?.(40);

  const ext = compressed.mimeType === "image/png"
    ? "png"
    : compressed.mimeType === "image/jpeg"
    ? "jpg"
    : "webp";
  const uploadFile = new File([compressed.blob], `${spec.key}.${ext}`, {
    type: compressed.mimeType,
  });

  const formData = new FormData();
  formData.append("file", uploadFile);
  formData.append("preset", spec.key);

  const uploaded = await new Promise<{ url: string; path: string; sizeBytes: number }>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/media/upload");
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = 40 + Math.round((ev.loaded / ev.total) * 55);
          onProgress?.(Math.min(95, pct));
        }
      };
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || "{}") as {
            url?: string;
            path?: string;
            sizeBytes?: number;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && json.url) {
            onProgress?.(100);
            resolve({
              url: json.url,
              path: json.path ?? "",
              sizeBytes: json.sizeBytes ?? compressed.blob.size,
            });
          } else {
            reject(new Error(json.error ?? "Upload failed."));
          }
        } catch {
          reject(new Error("Invalid upload response."));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload."));
      xhr.send(formData);
    }
  );

  return {
    url: uploaded.url,
    path: uploaded.path,
    originalBytes: file.size,
    compressedBytes: uploaded.sizeBytes,
    compressionPercent: computeCompressionPercent(file.size, uploaded.sizeBytes),
    originalWidth: compressed.originalWidth,
    originalHeight: compressed.originalHeight,
    outputWidth: compressed.outputWidth,
    outputHeight: compressed.outputHeight,
  };
}

export async function deleteUploadedMedia(url: string): Promise<void> {
  if (!url.startsWith("/api/media/") && !url.includes(".amazonaws.com/")) return;
  await fetch(`/api/admin/media/upload?url=${encodeURIComponent(url)}`, {
    method: "DELETE",
  }).catch(() => undefined);
}
