"use client";

import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastMessage {
  type: "ok" | "err";
  text: string;
}

interface AdminToastProps {
  feedback: ToastMessage | null;
  onDismiss?: () => void;
  autoHideMs?: number;
}

export function AdminToast({
  feedback,
  onDismiss,
  autoHideMs = 4500,
}: AdminToastProps) {
  useEffect(() => {
    if (!feedback || !onDismiss || autoHideMs <= 0) return;
    const timer = window.setTimeout(onDismiss, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [feedback, onDismiss, autoHideMs]);

  if (!feedback) return null;

  const isOk = feedback.type === "ok";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed right-4 top-16 z-50 flex max-w-md items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium shadow-lg ${
        isOk
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-900"
      }`}
    >
      {isOk ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
      )}
      <span className="flex-1">{feedback.text}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-0.5 text-slate-400 transition-colors hover:bg-black/5 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
