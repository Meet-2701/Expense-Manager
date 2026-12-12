"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { restoreEntry, softDeleteEntry } from "@/app/entries/actions";
import { Button } from "@/components/ui/button";
import { dayLabel, formatSignedINR } from "@/lib/format";
import type { EntryRow } from "@/lib/ledger";

const UNDO_SECONDS = 6;

export function EntryList({
  entries,
  emptyTitle = "This month is empty",
}: {
  entries: EntryRow[];
  emptyTitle?: string;
}) {
  const [confirmTarget, setConfirmTarget] = useState<EntryRow | null>(null);
  const [toast, setToast] = useState<{ entry: EntryRow; label: string } | null>(
    null,
  );
  const [seconds, setSeconds] = useState(UNDO_SECONDS);
  const [isPending, setIsPending] = useState(false);
  const [, startTransition] = useTransition();

  const [optimisticEntries, applyOptimistic] = useOptimistic<
    EntryRow[],
    { type: "remove"; id: string } | { type: "restore"; entry: EntryRow }
  >(entries, (current, action) => {
    if (action.type === "remove") {
      return current.filter((item) => item.id !== action.id);
    }
    if (current.some((item) => item.id === action.entry.id)) return current;
    return [action.entry, ...current].sort((a, b) => b.date.localeCompare(a.date));
  });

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
    if (!confirmTarget || isPending) return;
    const entry = confirmTarget;
    const label = entry.note || entry.categoryName || "Entry";
    setConfirmTarget(null);
    setToast({ entry, label });
    setIsPending(true);
    startTransition(async () => {
      try {
        applyOptimistic({ type: "remove", id: entry.id });
        await softDeleteEntry(entry.id);
      } finally {
        setIsPending(false);
      }
    });
  }

  function undo() {
    if (!toast || isPending) return;
    const restored = toast.entry;
    setToast(null);
    setIsPending(true);
    startTransition(async () => {
      try {
        applyOptimistic({ type: "restore", entry: restored });
        await restoreEntry(restored.id);
      } finally {
        setIsPending(false);
      }
    });
  }

  return (
    <section className="mt-8">
      <h2 className="text-[13px] font-medium text-muted">
        {optimisticEntries.length}{" "}
        {optimisticEntries.length === 1 ? "entry" : "entries"}
      </h2>

      {optimisticEntries.length > 0 ? (
        <ul className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
          {optimisticEntries.map((entry) => {
            const signed =
              entry.direction === "give" ? -entry.amountPaise : entry.amountPaise;
            const meta = [dayLabel(entry.date), entry.categoryName]
              .filter(Boolean)
              .join(" · ");

            return (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <Link
                  href={`/add?edit=${entry.id}`}
                  prefetch={true}
                  className="-ml-2 flex min-w-0 flex-1 items-center justify-between gap-4 rounded-xl px-2 py-1.5 transition-all duration-100 hover:bg-rule/25 active:scale-[0.99] active:bg-rule/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium">
                      {entry.note || entry.categoryName || "Entry"}
                    </span>
                    <span className="mt-1 block text-[12px] text-muted tabular-nums">
                      {meta}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[15px] font-semibold tabular-nums ${
                      entry.direction === "give" ? "text-give" : "text-get"
                    }`}
                  >
                    {formatSignedINR(signed)}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmTarget(entry)}
                  aria-label={`Delete ${entry.note || entry.categoryName || "entry"}`}
                  className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-all hover:bg-give-wash hover:text-give active:scale-[0.92]"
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
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="glass-card mt-3 rounded-2xl px-5 py-10 text-center">
          <p className="text-[14px] font-medium">{emptyTitle}</p>
          <p className="mt-1 text-[13px] text-muted">
            Add an entry and it lands here.
          </p>
        </div>
      )}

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
                disabled={isPending}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-give px-4 text-[13px] font-medium text-paper gloss-btn transition-all hover:opacity-92 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-give focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? "Deleting…" : "Delete"}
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
            className="cursor-pointer font-medium text-accent underline-offset-4 hover:underline"
          >
            Undo
          </button>
          <span className="tabular-nums text-muted">{seconds}s</span>
        </div>
      ) : null}
    </section>
  );
}
