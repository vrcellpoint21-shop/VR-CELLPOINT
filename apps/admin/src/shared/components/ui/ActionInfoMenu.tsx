"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";

export interface ActionMenuItem {
  label: string;
  onClick?: () => void;
  href?: string;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  dividerBefore?: boolean;
}

interface ActionInfoMenuProps {
  label: string;
  items: ActionMenuItem[];
}

export function ActionInfoMenu({ label, items }: ActionInfoMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 180;
    const estHeight = items.length * 34 + 16;
    const openUpward =
      window.innerHeight - rect.bottom < estHeight && rect.top > estHeight;

    const top = openUpward
      ? Math.max(8, rect.top - estHeight - 4)
      : Math.min(window.innerHeight - estHeight - 8, rect.bottom + 4);
    const left = Math.max(
      8,
      Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth)
    );

    setCoords({ top, left });
  };

  const handleToggle = () => {
    if (!open) {
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleScrollOrResize = () => setOpen(false);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open]);

  return (
    <div className="inline-flex justify-end">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        title="Actions"
        aria-label={label}
        aria-expanded={open}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition ${
          open
            ? "border-blue-500 bg-blue-50 text-blue-700"
            : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50 hover:text-blue-700"
        }`}
      >
        <Info className="h-3.5 w-3.5" />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <>
              <div
                className="fixed inset-0 z-50"
                onClick={() => setOpen(false)}
              />
              <div
                style={{ top: coords.top, left: coords.left, width: 180 }}
                className="fixed z-50 rounded-lg border border-slate-200 bg-white py-1 text-left shadow-xl"
              >
                {items.map((item) => {
                  const colorCls =
                    item.tone === "danger"
                      ? "text-red-600 hover:bg-red-50"
                      : item.tone === "primary"
                        ? "text-blue-700 hover:bg-blue-50"
                        : "text-slate-700 hover:bg-slate-50";

                  return (
                    <div key={item.label}>
                      {item.dividerBefore ? (
                        <div className="my-1 border-t border-slate-100" />
                      ) : null}
                      {item.href ? (
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={`flex w-full items-center px-3 py-1.5 text-[12px] font-medium ${colorCls}`}
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={item.disabled}
                          onClick={() => {
                            setOpen(false);
                            item.onClick?.();
                          }}
                          className={`flex w-full items-center px-3 py-1.5 text-[12px] font-medium disabled:opacity-50 ${colorCls}`}
                        >
                          {item.label}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>,
            document.body
          )
        : null}
    </div>
  );
}
