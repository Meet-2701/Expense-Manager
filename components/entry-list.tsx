"use client";

import { useEffect, useState, useTransition } from "react";
import { restoreEntry, softDeleteEntry } from "@/app/entries/actions";
import { dayLabel, formatSignedINR } from "@/lib/format";
import type { EntryRow } from "@/lib/ledger";

const UNDO_SECONDS = 10;

export function EntryList({ entries }: { entries: EntryRow[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: string; label: string } | null>(null);
  const [seconds, setSeconds] = useState(UNDO_SECONDS);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!toast) return;
    setSeconds(UNDO_SECONDS);

    const tick = setInterval(() => {
      setSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    const expire = setTimeout(() => setToast(null), UNDO_SECONDS * 1000);

    return () => {
      clearInterval(tick);
      clearTimeout(expire);
    };
  }, [toast]);

  function remove(entry: EntryRow) {
    setPendingId(entry.id);
    const label = entry.note || entry.categoryName || "Entry";
    startTransition(async () => {
      await softDeleteEntry(entry.id);
      setPendingId(null);
      setToast({ id: entry.id, label });
    });
  }

  function undo() {
    if (!toast) return;
    const id = toast.id;
    setToast(null);
    startTransition(async () => {
      await restoreEntry(id);
    });
  }

  return (
    <section className="mt-8">
      <h2 className="text-[13px] font-medium text-muted">
        {entries.length} {entries.length === 1 ? "entry" : "entries"}
      </h2>

      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        {entries.map((entry) => {
          const signed = entry.direction === "give" ? -entry.amountPaise : entry.amountPaise;
          const meta = [dayLabel(entry.date), entry.categoryName]
            .filter(Boolean)
            .join(" · ");

          return (
            <li
              key={entry.id}
              className={`flex items-baseline justify-between gap-4 py-3.5 ${
                pendingId === entry.id ? "opacity-40" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium">
                  {entry.note || entry.categoryName || "Entry"}
                </p>
                <p className="mt-1 text-[12px] text-muted tabular-nums">{meta}</p>
              </div>
              <div className="flex shrink-0 items-baseline gap-3">
                <span
                  className={`text-[15px] font-semibold tabular-nums ${
                    entry.direction === "give" ? "text-give" : "text-get"
                  }`}
                >
                  {formatSignedINR(signed)}
                </span>
                <button
                  type="button"
                  onClick={() => remove(entry)}
                  disabled={pendingId === entry.id}
                  aria-label={`Delete ${entry.note || "entry"}`}
                  className="grid size-7 place-items-center rounded-full text-muted transition-colors hover:bg-rule/50 hover:text-ink disabled:opacity-40"
                >
                  <svg
                    aria-hidden
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {toast ? (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-20 mx-auto flex w-fit items-center gap-4 rounded-full border border-rule bg-surface px-4 py-2.5 text-[13px] shadow-sm md:bottom-8"
        >
          <span className="max-w-[24ch] truncate">{toast.label} deleted</span>
          <button
            type="button"
            onClick={undo}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            Undo
          </button>
          <span className="tabular-nums text-muted">{seconds}s</span>
        </div>
      ) : null}
    </section>
  );
}
