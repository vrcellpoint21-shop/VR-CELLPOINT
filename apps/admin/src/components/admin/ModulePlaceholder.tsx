"use client";

import { AdminShell } from "./AdminShell";

interface ModulePlaceholderProps {
  title: string;
  description: string;
  scheduledDay: string;
}

export function ModulePlaceholder({
  title,
  description,
  scheduledDay,
}: ModulePlaceholderProps) {
  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            {title}
          </h1>
          <p className="text-sm text-on-surface-variant">{description}</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
          {scheduledDay}
        </span>
      </div>

      <div className="bg-surface border border-outline-variant rounded-xl p-8 text-center shadow-xs">
        <p className="font-title text-base font-semibold text-on-surface">
          {title} Module Ready for Backend Wiring
        </p>
        <p className="mt-1 text-sm text-on-surface-variant max-w-lg mx-auto">
          Database tables and API endpoints for this module are scheduled in{" "}
          {scheduledDay} of the VRCELL POINT build plan.
        </p>
      </div>
    </AdminShell>
  );
}
