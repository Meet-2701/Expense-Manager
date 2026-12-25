"use client";

import { useEffect, useState, useTransition } from "react";
import { deleteGroup } from "@/app/entries/actions";
import { Button } from "@/components/ui/button";

export function DeleteGroupButton({
  groupId,
  groupName,
  entryCount,
}: {
  groupId: string;
  groupName: string;
  entryCount: number;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!confirmOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !pending) setConfirmOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, pending]);

  function onConfirm() {
    if (pending) return;
    startTransition(async () => {
      await deleteGroup(groupId);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        aria-label={`Delete group ${groupName}`}
        className="glass-input grid size-9 cursor-pointer place-items-center rounded-xl text-muted transition-all hover:bg-give-wash hover:text-give active:scale-[0.94]"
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

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!pending) setConfirmOpen(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-group-title"
            aria-describedby="delete-group-desc"
            className="glass-card w-full max-w-[340px] rounded-[22px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="delete-group-title"
              className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
            >
              Delete {groupName}?
            </h3>
            <p id="delete-group-desc" className="mt-1.5 text-[13px] text-muted">
              {entryCount === 0
                ? "This group has no entries."
                : `This will also remove ${entryCount} ${entryCount === 1 ? "entry" : "entries"} inside it.`}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => setConfirmOpen(false)}
                className="h-10 w-full"
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={pending}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-give px-4 text-[13px] font-medium text-paper gloss-btn transition-all hover:opacity-92 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-give focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {pending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
