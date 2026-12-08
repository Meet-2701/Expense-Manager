"use client";

import Link from "next/link";
import { useState } from "react";
import { DesktopNav } from "./desktop-nav";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/app/login/actions";

export function SiteHeader() {
  const [showLock, setShowLock] = useState(false);

  return (
    <header className="flex items-center justify-between gap-4">
      <Link
        href="/"
        className="text-[15px] font-semibold tracking-[-0.01em] transition-opacity hover:opacity-70"
      >
        Khata
      </Link>
      <div className="flex items-center gap-4 relative">
        <DesktopNav />
        {showLock ? (
          <form action={logout} className="absolute right-0 top-full mt-2">
            <button
              type="submit"
              className="block px-3 py-2 rounded-[8px] bg-surface border border-rule text-[12.5px] text-muted transition-colors hover:text-ink hover:bg-rule/50"
            >
              Lock
            </button>
          </form>
        ) : null}
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setShowLock(!showLock)}
          className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-rule/50 hover:text-ink"
          aria-label={showLock ? "Close menu" : "Open menu"}
          aria-expanded={showLock}
        >
          <svg
            aria-hidden
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>
    </header>
  );
}
