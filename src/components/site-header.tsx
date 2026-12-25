"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ChangePasswordDialog } from "./change-password-dialog";
import { DesktopNav } from "./desktop-nav";
import { ThemeToggle } from "./theme-toggle";
import { logout, logoutAllDevices } from "@/app/login/actions";
import { APP_ICON, APP_NAME } from "@/lib/app-env";
import { usePendingPathname } from "./use-pending-pathname";

function MenuSubmitButton({
  label,
  pendingLabel,
  icon,
  tone = "default",
}: {
  label: string;
  pendingLabel: string;
  icon: React.ReactNode;
  tone?: "default" | "danger";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors hover:bg-rule/40 disabled:opacity-50 ${
        tone === "danger" ? "text-give" : "text-ink"
      }`}
    >
      {icon}
      {pending ? pendingLabel : label}
    </button>
  );
}

export function SiteHeader({
  user = null,
}: {
  user?: { name: string; email: string | null } | null;
}) {
  const { current, navigate } = usePendingPathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const analysisActive = current === "/analysis";

  return (
    <>
      <header className="glass-pill flex items-center justify-between gap-4 rounded-full px-4 py-2">
      <Link
        href="/"
        prefetch={true}
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] transition-opacity hover:opacity-75 active:scale-[0.98]"
      >
        <Image
          src={APP_ICON}
          alt=""
          width={22}
          height={22}
          priority
          className="size-[22px] rounded-md object-cover"
        />
        <span>{APP_NAME}</span>
      </Link>
      <div className="relative flex items-center gap-2" ref={menuRef}>
        <DesktopNav />
        <Link
          href="/analysis"
          prefetch={true}
          onClick={() => navigate("/analysis")}
          aria-label="Analysis"
          aria-current={analysisActive ? "page" : undefined}
          className={`grid size-9 place-items-center rounded-full transition-all duration-100 active:scale-[0.93] md:hidden ${
            analysisActive ? "bg-ink text-paper gloss-btn" : "glass-input text-muted hover:text-ink"
          }`}
        >
          <svg
            aria-hidden
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 3v18h18" />
            <path d="M7 14v4M12 10v8M17 6v12" />
          </svg>
        </Link>
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="glass-input grid size-9 cursor-pointer place-items-center rounded-full text-muted transition-all hover:text-ink active:scale-[0.93]"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          <svg
            aria-hidden
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
          </svg>
        </button>

        {menuOpen ? (
          <div className="glass-pill absolute right-0 top-full z-40 mt-2 min-w-[228px] max-w-[264px] rounded-2xl p-1.5">
            {user ? (
              <div className="border-b border-rule/70 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setPasswordDialogOpen(true);
                  }}
                  aria-label={`Change password for ${user.name}`}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-rule/40 active:bg-rule/55"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {user.name}
                    </span>
                    {user.email ? (
                      <span className="block truncate text-[12px] text-muted">
                        {user.email}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-[11.5px] font-medium text-accent">
                      Change password
                    </span>
                  </span>
                  <svg
                    aria-hidden
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 text-muted/70 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            ) : null}
            <form action={logout} className={user ? "mt-1" : ""}>
              <MenuSubmitButton
                label="Sign out"
                pendingLabel="Signing out…"
                icon={
                  <svg
                    aria-hidden
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-muted"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                }
              />
            </form>
            <form action={logoutAllDevices}>
              <MenuSubmitButton
                label="Sign out all devices"
                pendingLabel="Signing out…"
                tone="danger"
                icon={
                  <svg
                    aria-hidden
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                }
              />
            </form>
          </div>
        ) : null}
      </div>
      </header>
      {passwordDialogOpen && user ? (
        <ChangePasswordDialog
          user={user}
          onClose={() => setPasswordDialogOpen(false)}
        />
      ) : null}
    </>
  );
}
