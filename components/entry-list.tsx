"use client";

import { useEffect, useState, useTransition } from "react";
import { restoreEntry, softDeleteEntry } from "@/app/entries/actions";
import { Button } from "@/components/ui/button";
import { dayLabel, formatSignedINR } from "@/lib/format";
import type { EntryRow } from "@/lib/ledger";

const UNDO_SECONDS = 10;

export function EntryList({ entries }: { entries: EntryRow[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<EntryRow | null>(null);
  const [toast, setToast] = useState<{ id: string; label: string } | null>(null);
  const [seconds, setSeconds] = useState(UNDO_SECONDS);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!confirmTarget) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirmTarget(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmTarget]);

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

  function confirmDelete() {
    if (!confirmTarget) return;
    const entry = confirmTarget;
    setConfirmTarget(null);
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

      <ul className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
        {entries.map((entry) => {
          const signed = entry.direction === "give" ? -entry.amountPaise : entry.amountPaise;
          const meta = [dayLabel(entry.date), entry.categoryName]
            .filter(Boolean)
            .join(" · ");

          return (
            <li
              key={entry.id}
              className={`flex items-center justify-between gap-4 py-3.5 ${
                pendingId === entry.id ? "opacity-40" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium">
                  {entry.note || entry.categoryName || "Entry"}
                </p>
                <p className="mt-1 text-[12px] text-muted tabular-nums">{meta}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <span
                  className={`text-[15px] font-semibold tabular-nums ${
                    entry.direction === "give" ? "text-give" : "text-get"
                  }`}
                >
                  {formatSignedINR(signed)}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmTarget(entry)}
                  disabled={pendingId === entry.id}
                  aria-label={`Delete ${entry.note || entry.categoryName || "entry"}`}
                  className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-give-wash hover:text-give disabled:opacity-40 cursor-pointer"
                >
                  <svg
                    aria-hidden
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {confirmTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
          onClick={() => setConfirmTarget(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-desc"
            className="glass-card w-full max-w-[340px] rounded-[22px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="delete-dialog-title"
              className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
            >
              Delete this entry?
            </h3>
            <p id="delete-dialog-desc" className="mt-1.5 text-[13px] text-muted">
              <span className="font-medium text-ink">
                {confirmTarget.note || confirmTarget.categoryName || "Entry"}
              </span>{" "}
              ·{" "}
              <span
                className={`font-semibold tabular-nums ${
                  confirmTarget.direction === "give" ? "text-give" : "text-get"
                }`}
              >
                {formatSignedINR(
                  confirmTarget.direction === "give"
                    ? -confirmTarget.amountPaise
                    : confirmTarget.amountPaise,
                )}
              </span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmTarget(null)}
                className="h-10 w-full"
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={confirmDelete}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-give px-4 text-[13px] font-medium text-paper gloss-btn transition-all hover:opacity-92 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-give focus-visible:ring-offset-2"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className="glass-pill fixed inset-x-0 bottom-24 z-20 mx-auto flex w-fit items-center gap-4 rounded-full px-4 py-2.5 text-[13px] md:bottom-8"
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
