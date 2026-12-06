"use client";

import Image from "next/image";
import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-10 shadow-sm text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center mb-5">
          <Image
            src="/vr-logo.png"
            alt="VRCELL POINT"
            width={48}
            height={48}
            unoptimized
            className="object-contain"
          />
        </div>
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-error-container flex items-center justify-center text-2xl">
          🔒
        </div>
        <h1 className="font-display text-2xl font-bold text-on-surface">
          Access Denied
        </h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Your role does not include the permission required for this area.
          Contact a Super Admin if you need access.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-primary px-8 py-2.5 text-sm font-semibold text-on-primary hover:bg-secondary"
        >
          Back to Dashboard
        </Link>
        <p className="mt-4 text-xs text-on-surface-variant">
          Error code: 403 — Insufficient role permissions
        </p>
      </div>
    </div>
  );
}
