"use client";

import { useActionState, useState, type Ref } from "react";
import {
  claimOwner,
  login,
  signup,
  type AuthFormState,
} from "@/app/login/actions";
import { Button } from "@/components/ui/button";

const inputClass =
  "glass-input mt-1 h-12 w-full rounded-xl px-3.5 text-[15px] outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20";

export function PasswordField({
  label,
  name,
  autoComplete,
  placeholder,
  autoFocus = false,
  inputRef,
}: {
  label: string;
  name: string;
  autoComplete: string;
  placeholder: string;
  autoFocus?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block">
      <span className="text-[12px] text-muted">{label}</span>
      <span className="relative mt-1 block">
        <input
          ref={inputRef}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required
          maxLength={128}
          placeholder={placeholder}
          className="glass-input h-12 w-full rounded-xl pl-3.5 pr-16 text-[15px] outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg px-2 py-1 text-[12px] font-medium text-muted transition-colors hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    login,
    null,
  );
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="mt-5 space-y-3.5">
      <label className="block">
        <span className="text-[12px] text-muted">Email</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
      </label>

      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter password"
      />

      {state?.error ? (
        <p role="alert" className="text-[13px] text-give">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        className="mt-1 w-full"
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signup,
    null,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="mt-5 space-y-3.5">
      <label className="block">
        <span className="text-[12px] text-muted">Name</span>
        <input
          name="name"
          type="text"
          autoComplete="name"
          autoFocus
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="text-[12px] text-muted">Email</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
      </label>

      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="At least 8 chars, letters + numbers"
      />

      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Repeat password"
      />

      {state?.error ? (
        <p role="alert" className="text-[13px] text-give">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        className="mt-1 w-full"
      >
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}

export function ClaimOwnerForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    claimOwner,
    null,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="mt-5 space-y-3.5">
      <PasswordField
        label="Current passcode"
        name="passcode"
        autoComplete="current-password"
        placeholder="Existing server passcode"
        autoFocus
      />

      <label className="block">
        <span className="text-[12px] text-muted">Name</span>
        <input
          name="name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="text-[12px] text-muted">New login email</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
      </label>

      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        placeholder="At least 8 chars, letters + numbers"
      />

      <PasswordField
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Repeat password"
      />

      {state?.error ? (
        <p role="alert" className="text-[13px] text-give">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        className="mt-1 w-full"
      >
        {pending ? "Claiming ledger…" : "Claim ledger"}
      </Button>
    </form>
  );
}
