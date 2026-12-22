"use client";

import { ChangeEvent, DragEvent, useState } from "react";
import { ImagePickerField } from "./ImagePickerField";
import {
  compressAndUploadImage,
  deleteUploadedMedia,
  formatBytes,
} from "./image-compression";
import {
  ImageGuidelinePresetKey,
  ImageGuidelineSpec,
  resolveImageGuideline,
} from "./image-guidelines";

interface MultiImagePickerFieldProps {
  values: string[];
  onChange: (nextValues: string[]) => void;
  searchQuery?: string;
  guideline?: ImageGuidelinePresetKey | ImageGuidelineSpec;
  maxFileSizeMb?: number;
  maxKb?: number;
  maxImages?: number;
  compact?: boolean;
  onError?: (message: string) => void;
}

export function MultiImagePickerField({
  values,
  onChange,
  searchQuery = "mobile spare part",
  guideline = "product",
  maxFileSizeMb,
  maxKb = 512,
  maxImages = 8,
  compact = false,
  onError,
}: MultiImagePickerFieldProps) {
  const [draftUrl, setDraftUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const [dimWarning, setDimWarning] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [lastStats, setLastStats] = useState<string | null>(null);

  const spec = resolveImageGuideline(guideline, "square");
  const effectiveMaxMb = maxFileSizeMb ?? spec.maxSizeMb;

  const appendUrls = (newUrls: string[]) => {
    const combined = [...values];
    for (const raw of newUrls) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      if (!combined.includes(trimmed) && combined.length < maxImages) {
        combined.push(trimmed);
      }
    }
    onChange(combined);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const added: string[] = [];
    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      try {
        setUploadProgress(5);
        const result = await compressAndUploadImage({
          file,
          spec,
          maxSourceMb: maxFileSizeMb ?? 1024,
          targetKb: maxKb,
          onProgress: (pct) => setUploadProgress(pct),
        });
        if (
          result.originalWidth !== spec.width ||
          result.originalHeight !== spec.height
        ) {
          setDimWarning(
            `"${file.name}" is ${result.originalWidth} × ${result.originalHeight} px — recommended ${spec.width} × ${spec.height} px (${spec.aspectRatio}).`
          );
        } else {
          setDimWarning(null);
        }
        setLastStats(
          `Original: ${formatBytes(result.originalBytes)} → Compressed: ${formatBytes(result.compressedBytes)} (${result.compressionPercent}% saved)`
        );
        added.push(result.url);
      } catch (err) {
        onError?.(
          err instanceof Error ? err.message : `Unable to process "${file.name}".`
        );
      }
    }
    setUploadProgress(null);
    if (added.length > 0) {
      appendUrls(added);
    }
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    await handleFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFiles(e.dataTransfer.files);
      return;
    }
    const text =
      e.dataTransfer.getData("text/uri-list") ||
      e.dataTransfer.getData("text/plain");
    if (text?.trim()) {
      appendUrls([text.trim()]);
    }
  };

  const setPrimary = (idx: number) => {
    if (idx <= 0 || idx >= values.length) return;
    const next = [...values];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  const removeAt = (idx: number) => {
    const removed = values[idx];
    onChange(values.filter((_, i) => i !== idx));
    if (removed) void deleteUploadedMedia(removed);
  };

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div
        className={`rounded-md border border-outline-variant/70 bg-surface-container-low/70 text-on-surface-variant flex flex-wrap items-center gap-x-2.5 gap-y-0.5 ${
          compact ? "px-2 py-1 text-[10px]" : "px-3 py-2 text-[11px]"
        }`}
      >
        <span className="font-semibold text-on-surface">
          Recommended: {spec.width} × {spec.height} px ({spec.aspectRatio})
        </span>
        <span>Formats: {spec.formats}</span>
        <span>Max: {effectiveMaxMb} MB</span>
        {!compact ? <span>Quality: {spec.recommendedQuality}</span> : null}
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
      {lastStats ? (
        <p className="text-[11px] font-medium text-emerald-700">{lastStats}</p>
      ) : null}
      {dimWarning ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900">
          {dimWarning}
        </div>
      ) : null}
      {values.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {values.map((url, idx) => (
            <div
              key={`${url.slice(0, 32)}-${idx}`}
              className={`relative overflow-hidden rounded-xl border p-1.5 bg-surface-container-low ${
                idx === 0 ? "border-primary ring-1 ring-primary/30" : "border-outline-variant"
              }`}
            >
              <img
                src={url}
                alt={`Product image ${idx + 1}`}
                className={`${compact ? "h-16" : "h-24"} w-full rounded-lg bg-white object-contain`}
              />
              <p className="mt-1 text-center text-[10px] font-semibold text-emerald-700">
                ✓ Uploaded
              </p>
              {idx === 0 && (
                <span className="absolute left-2.5 top-2.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  Primary
                </span>
              )}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white shadow-sm hover:bg-rose-700"
                title="Remove image"
                aria-label={`Remove image ${idx + 1}`}
              >
                ×
              </button>
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => setPrimary(idx)}
                  className="mt-1.5 w-full rounded-md border border-outline-variant bg-surface px-2 py-1 text-[10px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                >
                  Set as Primary
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed text-center transition-colors ${
          compact ? "p-2.5" : "p-4"
        } ${
          dragging
            ? "border-primary bg-primary-container/20"
            : "border-outline-variant bg-surface-container-low"
        }`}
      >
        <p className="text-xs font-semibold text-on-surface">
          Upload multiple product images ({values.length}/{maxImages})
        </p>
        <p className="mt-0.5 text-[11px] text-on-surface-variant">
          Drag &amp; drop multiple files here or browse from computer (max {maxKb} KB each)
        </p>
        <label className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
          <span>+ Select Images</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileInput}
            className="hidden"
          />
        </label>
      </div>

      <ImagePickerField
        value={draftUrl}
        onChange={(next) => {
          if (next.trim()) {
            appendUrls([next.trim()]);
            setDraftUrl("");
          } else {
            setDraftUrl("");
          }
        }}
        searchQuery={searchQuery}
        placeholder="Or paste an image URL / Search Google to add to gallery"
        recommendedText="Recommended: 800 × 800 px (1:1 square, max 512 KB) • Adds to image gallery"
        maxKb={maxKb}
        compact
        onError={onError}
      />
    </div>
  );
}
