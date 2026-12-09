"use client";

import { ClipboardEvent, DragEvent, useState } from "react";

interface ImagePickerFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  searchQuery?: string;
  placeholder?: string;
  recommendedText?: string;
  maxKb?: number;
  compact?: boolean;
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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Unable to read image file."));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlKb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const base64Length = dataUrl.length - commaIdx - 1;
  return Math.round((base64Length * 3) / 4 / 1024);
}

/**
 * Compresses local images into HD WebP (1080px square or 1600px banner)
 * to save mobile data while preserving crisp high-DPI clarity.
 */
async function compressToHdWebP(
  file: File,
  maxKb: number,
  previewAspect: "square" | "banner"
): Promise<{ dataUrl: string; kb: number }> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const maxDim = previewAspect === "banner" ? 1600 : 1080;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ dataUrl: rawDataUrl, kb: Math.round(file.size / 1024) });
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, width, height);

      const qualities = [0.85, 0.78, 0.7];
      let output = canvas.toDataURL("image/webp", qualities[0]);
      if (!output.startsWith("data:image/webp")) {
        output = canvas.toDataURL("image/jpeg", qualities[0]);
      }

      for (let i = 1; i < qualities.length; i++) {
        if (estimateDataUrlKb(output) <= maxKb) break;
        const next = canvas.toDataURL("image/webp", qualities[i]);
        output = next.startsWith("data:image/webp")
          ? next
          : canvas.toDataURL("image/jpeg", qualities[i]);
      }

      resolve({ dataUrl: output, kb: estimateDataUrlKb(output) });
    };
    img.onerror = () => reject(new Error("Invalid image file."));
    img.src = rawDataUrl;
  });
}

export function ImagePickerField({
  value,
  onChange,
  searchQuery,
  placeholder = "Paste image URL, upload, or drag & drop image here",
  recommendedText,
  maxKb = 512,
  compact = false,
  previewAspect = "square",
  onError,
}: ImagePickerFieldProps) {
  const [dragging, setDragging] = useState(false);
  const [compressedKb, setCompressedKb] = useState<number | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      onError?.("Please drop or select a valid image file (PNG, JPG, WebP).");
      return;
    }
    try {
      const { dataUrl, kb } = await compressToHdWebP(
        file,
        maxKb,
        previewAspect
      );
      setCompressedKb(kb);
      onChange(dataUrl);
    } catch {
      onError?.(
        `Image could not be processed. Keep images under ${maxKb} KB or paste an image URL.`
      );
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
      setCompressedKb(null);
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
      className={`rounded-lg border-2 border-dashed transition-colors ${
        dragging
          ? "border-primary bg-primary-container/25"
          : "border-outline-variant bg-surface-container-low/60"
      } ${compact ? "p-2.5 space-y-2" : "p-3 space-y-2"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setCompressedKb(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className={`flex-1 min-w-[180px] rounded-lg border border-outline-variant bg-surface px-3 ${
            compact ? "py-1.5 text-xs" : "py-2 text-xs sm:text-sm"
          } text-on-surface outline-none focus:border-primary`}
        />
        <button
          type="button"
          onClick={openGoogleImageSearch}
          title={
            searchQuery?.trim()
              ? `Search Google Images for "${searchQuery.trim()}"`
              : "Search Google Images"
          }
          className={`inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary-container/40 font-semibold text-primary hover:bg-primary-container ${
            compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2 text-xs"
          }`}
        >
          <span>Search Google</span>
        </button>
        <label
          className={`cursor-pointer rounded-lg border border-outline-variant bg-surface font-semibold text-on-surface hover:border-primary ${
            compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2 text-xs"
          }`}
        >
          Upload
          <input
            type="file"
            accept="image/*"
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
              setCompressedKb(null);
              onChange("");
            }}
            className={`rounded-lg border border-outline-variant bg-surface text-on-surface-variant hover:text-error ${
              compact ? "px-2 py-1.5 text-[11px]" : "px-2.5 py-2 text-xs"
            }`}
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-on-surface-variant">
          {dragging
            ? "Drop image file or Google image here..."
            : compressedKb !== null
            ? `Compressed to HD WebP (${compressedKb} KB) • Data-saver ready`
            : recommendedText ??
              `Auto-compressed to HD WebP (max ${maxKb} KB) • Drag & drop, paste, or Search Google.`}
        </p>
        {value ? (
          previewAspect === "banner" ? (
            <div className="w-full overflow-hidden rounded-lg border border-outline-variant bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Banner preview"
                className="aspect-[8/3] max-h-32 w-full object-cover"
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Preview"
              className="h-10 w-10 rounded-lg border border-outline-variant bg-surface object-cover"
            />
          )
        ) : null}
      </div>
    </div>
  );
}
