"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { monthLabel } from "@/lib/format";

export function MonthPicker({
  months,
  value,
}: {
  months: string[];
  value: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [optimisticValue, setOptimisticValue] = useState(value);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOptimisticValue(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    // Prefetch every month option as soon as the dropdown opens
    for (const m of months) {
      if (m !== value) router.prefetch(`/analysis?month=${m}`);
    }
    function onPointerDown(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, months, value, router]);

  function selectMonth(month: string) {
    setOpen(false);
    if (month !== optimisticValue) {
      setOptimisticValue(month);
      startTransition(() => {
        router.push(`/analysis?month=${month}`);
      });
    }
  }

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select month"
        className="glass-input inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[12.5px] font-medium text-ink transition-all hover:bg-surface/90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span>{monthLabel(optimisticValue)}</span>
        {isPending ? (
          <span
            aria-hidden
            className="inline-block size-3 animate-spin rounded-full border-2 border-muted/35 border-t-ink"
          />
        ) : (
          <svg
            aria-hidden
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`text-muted transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label="Months"
          className="glass-pill absolute right-0 top-full z-40 mt-2 max-h-[260px] min-w-[180px] overflow-y-auto rounded-2xl p-1.5"
        >
          {months.map((month) => {
            const selected = month === optimisticValue;
            return (
              <li key={month} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => selectMonth(month)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-all active:scale-[0.98] ${
                    selected
                      ? "bg-ink font-medium text-paper gloss-btn"
                      : "text-ink hover:bg-rule/40"
                  }`}
                >
                  <span>{monthLabel(month)}</span>
                  {selected ? (
                    <svg
                      aria-hidden
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
