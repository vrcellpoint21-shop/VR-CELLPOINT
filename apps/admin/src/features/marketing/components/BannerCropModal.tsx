"use client";

import { PointerEvent, useEffect, useRef, useState } from "react";
import { IMAGE_GUIDELINES } from "../../../shared/components/media/image-guidelines";
import { compressAndUploadImage } from "../../../shared/components/media/image-compression";

interface BannerCropModalProps {
  open: boolean;
  sourceUrl: string;
  title?: string;
  submitLabel?: string;
  onClose: () => void;
  onCropped: (uploadedUrl: string) => void;
  onError?: (message: string) => void;
}

const TARGET_WIDTH = 1920;
const TARGET_HEIGHT = 920;

export function BannerCropModal({
  open,
  sourceUrl,
  title = "Crop & Zoom Banner (1920 × 920 px)",
  submitLabel = "Apply Crop & Upload",
  onClose,
  onCropped,
  onError,
}: BannerCropModalProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [frameSize, setFrameSize] = useState({ width: 640, height: 200 });
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);
    setLocalError(null);
  }, [open, sourceUrl]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !processing) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, processing, onClose]);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      if (!frameRef.current) return;
      const rect = frameRef.current.getBoundingClientRect();
      if (rect.width > 0) {
        setFrameSize({
          width: rect.width,
          height: rect.width * (TARGET_HEIGHT / TARGET_WIDTH),
        });
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  if (!open || !sourceUrl) return null;

  const baseScale = naturalSize
    ? Math.max(
        frameSize.width / naturalSize.width,
        frameSize.height / naturalSize.height
      )
    : 1;

  const drawW = naturalSize ? naturalSize.width * baseScale * zoom : frameSize.width;
  const drawH = naturalSize ? naturalSize.height * baseScale * zoom : frameSize.height;
  const drawX = (frameSize.width - drawW) / 2 + offset.x;
  const drawY = (frameSize.height - drawH) / 2 + offset.y;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleFitFull = () => {
    if (!naturalSize) return;
    const containScale = Math.min(
      frameSize.width / naturalSize.width,
      frameSize.height / naturalSize.height
    );
    const fitZoom = Math.max(0.3, Math.min(3, containScale / baseScale));
    setZoom(Number(fitZoom.toFixed(2)));
    setOffset({ x: 0, y: 0 });
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = async () => {
    if (!imgRef.current || !naturalSize) {
      setLocalError("Image is still loading.");
      return;
    }

    setProcessing(true);
    setLocalError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = TARGET_WIDTH;
      canvas.height = TARGET_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas context unavailable.");
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

      const exportRatio = TARGET_WIDTH / frameSize.width;
      ctx.drawImage(
        imgRef.current,
        drawX * exportRatio,
        drawY * exportRatio,
        drawW * exportRatio,
        drawH * exportRatio
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.92)
      );
      if (!blob) {
        throw new Error("Unable to export cropped banner.");
      }

      const file = new File([blob], `banner-${Date.now()}.webp`, {
        type: "image/webp",
      });
      const result = await compressAndUploadImage({
        file,
        spec: IMAGE_GUIDELINES.banner,
        targetKb: 800,
      });

      onCropped(result.url);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.toLowerCase().includes("tainted")
          ? "External image URL blocks cropping due to CORS. Please upload the image file from your device."
          : err instanceof Error
            ? err.message
            : "Failed to crop and upload banner.";
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/55 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-modal-in w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-[16px] font-semibold text-slate-900">{title}</h2>
            <p className="text-[12px] text-slate-500">
              Drag the image to reposition and use Zoom In / Zoom Out to frame inside the fixed 1920 × 920 px banner.
            </p>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="rounded px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        {localError ? (
          <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {localError}
          </div>
        ) : null}

        {/* Fixed 16:5 Crop Viewport */}
        <div className="mt-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ height: `${frameSize.height}px` }}
            className={`relative w-full select-none overflow-hidden rounded-lg border-2 border-blue-500 bg-slate-100 ${
              dragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={sourceUrl}
              alt="Banner crop preview"
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                setNaturalSize({
                  width: img.naturalWidth || img.width,
                  height: img.naturalHeight || img.height,
                });
              }}
              onError={() =>
                setLocalError(
                  "Could not load image for cropping. Try uploading a local file."
                )
              }
              style={{
                position: "absolute",
                left: `${drawX}px`,
                top: `${drawY}px`,
                width: `${drawW}px`,
                height: `${drawH}px`,
                maxWidth: "none",
                maxHeight: "none",
                pointerEvents: "none",
              }}
            />

            {/* Rule-of-thirds overlay */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-b border-r border-white/30" />
              <div className="border-b border-r border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-b border-r border-white/30" />
              <div className="border-b border-r border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-r border-white/30" />
              <div className="border-r border-white/30" />
              <div />
            </div>

            <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold text-white">
              Fixed 1920 × 920 px (~2:1)
            </span>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <span className="text-xs font-semibold text-slate-700">Zoom</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))}
            className="h-7 w-7 rounded border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100"
            title="Zoom Out"
          >
            −
          </button>
          <input
            type="range"
            min={0.3}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="h-2 flex-1 min-w-[140px] cursor-pointer accent-blue-600"
          />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
            className="h-7 w-7 rounded border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100"
            title="Zoom In"
          >
            +
          </button>
          <span className="w-12 text-right text-xs font-semibold text-slate-700 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleFitFull}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Fit Full Image
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={processing || !naturalSize}
            onClick={() => void handleApplyCrop()}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {processing ? "Cropping & Uploading..." : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
