"use client";

interface TableSkeletonProps {
  columns: number;
  rows?: number;
}

export function TableSkeleton({ columns, rows = 6 }: TableSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={`skel-r-${rowIdx}`} className="border-b border-slate-100">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <td key={`skel-c-${rowIdx}-${colIdx}`} className="px-4 py-3">
              <div
                className={`h-3.5 animate-pulse rounded bg-slate-200/70 ${
                  colIdx === 0
                    ? "w-3/4"
                    : colIdx === columns - 1
                    ? "ml-auto w-14"
                    : "w-2/3"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
