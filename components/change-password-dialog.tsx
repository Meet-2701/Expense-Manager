"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  changePassword,
  type ChangePasswordFormState,
} from "@/app/login/actions";
import { PasswordField } from "@/components/auth-forms";
import { Button } from "@/components/ui/button";

export function ChangePasswordDialog({
  user,
  onClose,
}: {
  user: { name: string; email: string | null };
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    ChangePasswordFormState,
    FormData
  >(changePassword, null);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    currentPasswordRef.current?.focus();
  }, []);

  useEffect(() => {
    if (state?.ok) {
      doneButtonRef.current?.focus();
    }
  }, [state]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !pending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, pending]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/25 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        aria-describedby="change-password-desc"
        className="glass-card my-auto w-full max-w-[380px] rounded-[22px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="change-password-title"
          className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
        >
          Change password
        </h3>
        <p
          id="change-password-desc"
          className="mt-1 truncate text-[13px] text-muted"
        >
          {user.email ?? user.name}
        </p>

        {state?.ok ? (
          <>
            <p
              role="status"
              className="mt-4 rounded-xl bg-get-wash px-3.5 py-2.5 text-[13px] leading-relaxed text-get"
            >
              Password updated. Other devices have been signed out.
            </p>
            <Button
              ref={doneButtonRef}
              type="button"
              variant="primary"
              size="sm"
              onClick={onClose}
              className="mt-5 h-10 w-full"
            >
              Done
            </Button>
          </>
        ) : (
          <form action={formAction} className="mt-4 space-y-3.5">
            {user.email ? (
              <input
                type="email"
                value={user.email}
                autoComplete="username"
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
              />
            ) : null}

            <PasswordField
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              placeholder="Enter current password"
              inputRef={currentPasswordRef}
            />

            <PasswordField
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="At least 8 chars, letters + numbers"
            />

            <PasswordField
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat new password"
            />

            <p className="text-[12px] text-muted">
              Other signed-in devices will be signed out.
            </p>

            {state && !state.ok && state.error ? (
              <p role="alert" className="text-[13px] text-give">
                {state.error}
              </p>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={onClose}
                className="h-10 w-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={pending}
                className="h-10 w-full"
              >
                {pending ? "Updating…" : "Update password"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
