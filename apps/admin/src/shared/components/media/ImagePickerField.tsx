"use client";

import { ClipboardEvent, DragEvent, useState } from "react";
import {
  CompressedUploadResult,
  compressAndUploadImage,
  deleteUploadedMedia,
  formatBytes,
} from "./image-compression";
import {
  ImageGuidelinePresetKey,
  ImageGuidelineSpec,
  resolveImageGuideline,
} from "./image-guidelines";

interface ImagePickerFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  searchQuery?: string;
  placeholder?: string;
  recommendedText?: string;
  guideline?: ImageGuidelinePresetKey | ImageGuidelineSpec;
  maxFileSizeMb?: number;
  maxKb?: number;
  compact?: boolean;
  minimal?: boolean;
  previewAspect?: "square" | "banner";
  onError?: (message: string) => void;
}

function extractDroppedImageUrl(dt: DataTransfer): string | null {
  const html = dt.getData("text/html");
  if (html) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) {
      return match[1];
    }
  }

  const uriList = dt.getData("text/uri-list");
  const plain = dt.getData("text/plain");
  const candidate = (uriList || plain || "").trim().split(/\r?\n/)[0]?.trim();
  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (
      parsed.hostname.includes("google.") &&
      parsed.pathname.includes("imgres")
    ) {
      const directUrl = parsed.searchParams.get("imgurl");
      if (directUrl) return directUrl;
    }
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return candidate;
    }
  } catch {
    if (candidate.startsWith("data:image/")) {
      return candidate;
    }
  }
  return null;
}

export function ImagePickerField({
  value,
  onChange,
  searchQuery,
  placeholder = "Paste image URL, upload, or drag & drop image here",
  recommendedText,
  guideline,
  maxFileSizeMb,
  maxKb = 512,
  compact = false,
  minimal = false,
  previewAspect = "square",
  onError,
}: ImagePickerFieldProps) {
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadStats, setUploadStats] = useState<CompressedUploadResult | null>(null);
  const [uploadedDims, setUploadedDims] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const spec = resolveImageGuideline(guideline, previewAspect);
  const effectiveMaxMb = maxFileSizeMb ?? spec.maxSizeMb;

  const handleFile = async (file: File) => {
    setUploadProgress(5);
    try {
      const previousUrl = value;
      const result = await compressAndUploadImage({
        file,
        spec,
        maxSourceMb: maxFileSizeMb ?? 1024,
        targetKb: maxKb,
        onProgress: (pct) => setUploadProgress(pct),
      });
      setUploadStats(result);
      setUploadedDims({
        width: result.outputWidth,
        height: result.outputHeight,
      });
      onChange(result.url);
      if (previousUrl && previousUrl !== result.url) {
        void deleteUploadedMedia(previousUrl);
      }
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Image could not be uploaded."
      );
    } finally {
      setTimeout(() => setUploadProgress(null), 500);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
      return;
    }

    const droppedUrl = extractDroppedImageUrl(e.dataTransfer);
    if (droppedUrl) {
      setUploadStats(null);
      setUploadedDims(null);
      onChange(droppedUrl);
      return;
    }

    onError?.(
      "Could not read dropped image. Try dragging the image directly or copying its image address."
    );
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleFile(file);
          return;
        }
      }
    }
  };

  const openGoogleImageSearch = () => {
    const query = searchQuery?.trim() || "mobile spare parts";
    const url = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
      query
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={
        minimal
          ? `rounded-md border transition-colors p-2 space-y-1.5 ${
              dragging
                ? "border-blue-500 bg-blue-50/40"
                : "border-slate-200 bg-white"
            }`
          : `rounded-lg border-2 border-dashed transition-colors ${
              dragging
                ? "border-primary bg-primary-container/25"
                : "border-outline-variant bg-surface-container-low/60"
            } ${compact ? "p-2.5 space-y-2" : "p-3 space-y-2"}`
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {value ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              ✓ Uploaded
            </span>
          </div>
        ) : (
          <>
            <input
              type="text"
              value={value}
              onChange={(e) => {
                setUploadStats(null);
                setUploadedDims(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className={`flex-1 min-w-[160px] rounded-md border border-slate-200 bg-white px-2.5 ${
                minimal || compact ? "h-7 text-xs" : "py-2 text-xs sm:text-sm"
              } text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500`}
            />
            <button
              type="button"
              onClick={openGoogleImageSearch}
              title={
                searchQuery?.trim()
                  ? `Search Google Images for "${searchQuery.trim()}"`
                  : "Search Google Images"
              }
              className={`inline-flex items-center gap-1 rounded-md border font-medium transition-colors ${
                minimal
                  ? "h-7 border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-700 hover:bg-slate-100"
                  : compact
                  ? "border-primary/40 bg-primary-container/40 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary-container"
                  : "border-primary/40 bg-primary-container/40 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-container"
              }`}
            >
              <span>{minimal ? "Google" : "Search Google"}</span>
            </button>
          </>
        )}
        <label
          className={`inline-flex items-center cursor-pointer rounded-md border font-medium transition-colors ${
            minimal
              ? "h-7 border-slate-200 bg-white px-2.5 text-[11px] text-slate-800 hover:border-blue-500 hover:text-blue-600"
              : compact
              ? "border-outline-variant bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-on-surface hover:border-primary"
              : "border-outline-variant bg-surface px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary"
          }`}
        >
          {value ? "Replace" : "Upload"}
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => {
              const old = value;
              setUploadStats(null);
              setUploadedDims(null);
              onChange("");
              if (old) void deleteUploadedMedia(old);
            }}
            className={`rounded-md border border-slate-200 bg-white text-slate-500 hover:text-red-600 ${
              minimal || compact ? "h-7 px-2 text-[11px]" : "px-2.5 py-2 text-xs"
            }`}
          >
            Remove
          </button>
        ) : null}
      </div>

      {uploadProgress !== null ? (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-semibold text-primary">
            <span>Optimizing &amp; uploading...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
            <div
              className="h-full bg-primary transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      ) : null}

      {/* Standard Image Size & Upload Guidelines */}
      {minimal ? (
        <p className="text-[11px] text-slate-500">
          {spec.width}×{spec.height} px · {spec.formats} · Max {effectiveMaxMb} MB
        </p>
      ) : (
        <div className="rounded-md border border-outline-variant/70 bg-surface/80 px-2.5 py-1.5 text-[11px] text-on-surface-variant flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-on-surface">
            Recommended: {spec.width} × {spec.height} px ({spec.aspectRatio})
          </span>
          <span>Formats: {spec.formats}</span>
          <span>Max: {effectiveMaxMb} MB</span>
          <span>Quality: {spec.recommendedQuality}</span>
        </div>
      )}

      {uploadedDims &&
      (uploadedDims.width !== spec.width ||
        uploadedDims.height !== spec.height) ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
          Uploaded dimensions: {uploadedDims.width} × {uploadedDims.height} px — recommended{" "}
          {spec.width} × {spec.height} px ({spec.aspectRatio}) for best clarity.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {(dragging || uploadStats || Boolean(recommendedText)) ? (
          <p className="text-[11px] text-on-surface-variant">
            {dragging
              ? "Drop image file or Google image here..."
              : uploadStats
              ? `Original: ${formatBytes(uploadStats.originalBytes)} → Compressed: ${formatBytes(uploadStats.compressedBytes)} (${uploadStats.compressionPercent}% saved) • ${uploadStats.outputWidth}×${uploadStats.outputHeight} px`
              : recommendedText}
          </p>
        ) : null}
        {value ? (
          previewAspect === "banner" ? (
            <div className="w-full overflow-hidden rounded-lg border border-outline-variant bg-surface p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Banner preview"
                onLoad={(e) => {
                  const target = e.currentTarget;
                  if (target.naturalWidth && target.naturalHeight && !uploadedDims) {
                    setUploadedDims({
                      width: target.naturalWidth,
                      height: target.naturalHeight,
                    });
                  }
                }}
                className="max-h-36 w-full object-contain"
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Preview"
              onLoad={(e) => {
                const target = e.currentTarget;
                if (target.naturalWidth && target.naturalHeight && !uploadedDims) {
                  setUploadedDims({
                    width: target.naturalWidth,
                    height: target.naturalHeight,
                  });
                }
              }}
              className="h-14 w-14 rounded-lg border border-outline-variant bg-surface object-contain p-0.5"
            />
          )
        ) : null}
      </div>
    </div>
  );
}
