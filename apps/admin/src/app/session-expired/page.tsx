"use client";

import Image from "next/image";
import Link from "next/link";

export default function SessionExpiredPage() {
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
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-warning-container flex items-center justify-center text-2xl">
          ⏱
        </div>
        <h1 className="font-display text-2xl font-bold text-on-surface">
          Session Expired
        </h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Your admin console session has timed out for security. Please sign
          in again to continue managing the store.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-primary px-8 py-2.5 text-sm font-semibold text-on-primary hover:bg-secondary"
        >
          Sign In Again
        </Link>
        <p className="mt-4 text-xs text-on-surface-variant">
          Sessions expire after 12 hours of inactivity.
        </p>
      </div>
    </div>
  );
}
