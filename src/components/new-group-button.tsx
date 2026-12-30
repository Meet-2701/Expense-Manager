"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createGroup, type GroupFormState } from "@/app/entries/actions";
import { Button } from "@/components/ui/button";

export function NewGroupButton({
  size = "sm",
  variant = "secondary",
  className = "",
}: {
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "primary" | "secondary" | "outline" | "ghost";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<GroupFormState, FormData>(
    createGroup,
    null,
  );

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !pending) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, pending]);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        className={className}
      >
        <svg
          aria-hidden
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>New group</span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!pending) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-group-title"
            className="glass-card w-full max-w-[360px] rounded-[22px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="new-group-title"
              className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
            >
              New expense group
            </h3>
            <p className="mt-1 text-[13px] text-muted">
              Track a trip or event separately from your monthly ledger.
            </p>

            <form action={formAction} className="mt-4">
              <label className="block">
                <span className="text-[12px] text-muted">Group name</span>
                <input
                  ref={inputRef}
                  name="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  placeholder="e.g. Goa trip"
                  className="glass-input mt-1 h-10 w-full rounded-xl px-3 text-[14px] outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </label>

              {state?.error ? (
                <p role="alert" className="mt-2.5 text-[13px] text-give">
                  {state.error}
                </p>
              ) : null}

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="h-10 w-full"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={pending || name.trim().length === 0}
                  className="h-10 w-full"
                >
                  {pending ? "Creating…" : "Create group"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
