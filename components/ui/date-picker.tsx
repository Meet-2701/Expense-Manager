"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseYMD(value: string): { year: number; month: number; day: number } {
  const [y, m, d] = value.split("-").map(Number);
  if (y && m && d) return { year: y, month: m - 1, day: d };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function toYMD(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatDisplay(value: string): string {
  const { year, month, day } = parseYMD(value);
  return `${day} ${MONTHS[month].slice(0, 3)} ${year}`;
}

export function DatePicker({
  name,
  triggerId,
  value,
  onChange,
  today,
}: {
  name: string;
  triggerId?: string;
  value: string;
  onChange: (next: string) => void;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [browsedView, setBrowsedView] = useState<{
    forValue: string;
    year: number;
    month: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeView = useMemo(() => {
    if (browsedView && browsedView.forValue === value) {
      return { year: browsedView.year, month: browsedView.month };
    }
    const parsed = parseYMD(value);
    return { year: parsed.year, month: parsed.month };
  }, [browsedView, value]);

  const { year: viewYear, month: viewMonth } = activeView;

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const result: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) result.push(null);
    for (let d = 1; d <= daysInMonth; d++) result.push(d);
    return result;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    setBrowsedView(
      viewMonth === 0
        ? { forValue: value, year: viewYear - 1, month: 11 }
        : { forValue: value, year: viewYear, month: viewMonth - 1 },
    );
  }

  function nextMonth() {
    setBrowsedView(
      viewMonth === 11
        ? { forValue: value, year: viewYear + 1, month: 0 }
        : { forValue: value, year: viewYear, month: viewMonth + 1 },
    );
  }

  function selectDay(day: number) {
    onChange(toYMD(viewYear, viewMonth, day));
    setBrowsedView(null);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={value} />

      <button
        id={triggerId}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="glass-input flex h-10 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[14px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="flex items-center gap-2.5">
          <svg
            aria-hidden
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-muted"
          >
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span className="font-medium text-ink">{formatDisplay(value)}</span>
        </span>
        <span className="text-[12px] text-muted">
          {value === today ? "Today" : "Change"}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Choose date"
          className="glass-pill absolute bottom-full left-0 z-40 mb-2 w-full min-w-[272px] max-w-[320px] rounded-2xl p-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-rule/50 hover:text-ink"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">
              {MONTHS[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-rule/50 hover:text-ink"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1 text-center">
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              const ymd = toYMD(viewYear, viewMonth, day);
              const isSelected = ymd === value;
              const isToday = ymd === today;

              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => selectDay(day)}
                  aria-pressed={isSelected}
                  className={`grid h-8 w-full place-items-center rounded-lg text-[13px] tabular-nums transition-all ${
                    isSelected
                      ? "bg-ink font-semibold text-paper gloss-btn"
                      : isToday
                        ? "border border-accent/45 font-medium text-ink hover:bg-rule/40"
                        : "text-ink hover:bg-rule/40"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-rule/70 pt-2">
            <button
              type="button"
              onClick={() => {
                onChange(today);
                setBrowsedView(null);
                setOpen(false);
              }}
              className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-accent transition-colors hover:bg-rule/40"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2.5 py-1 text-[12px] text-muted transition-colors hover:bg-rule/40 hover:text-ink"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
