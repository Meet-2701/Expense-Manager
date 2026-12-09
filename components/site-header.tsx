"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DesktopNav } from "./desktop-nav";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/app/login/actions";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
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

  const analysisActive = pathname === "/analysis";

  return (
    <header className="glass-pill flex items-center justify-between gap-4 rounded-full px-4 py-2">
      <Link
        href="/"
        className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] transition-opacity hover:opacity-75"
      >
        <Image
          src="/icon.png"
          alt=""
          width={22}
          height={22}
          priority
          className="size-[22px] rounded-md object-cover"
        />
        <span>Khata</span>
      </Link>
      <div className="relative flex items-center gap-2" ref={menuRef}>
        <DesktopNav />
        <Link
          href="/analysis"
          aria-label="Analysis"
          aria-current={analysisActive ? "page" : undefined}
          className={`grid size-9 place-items-center rounded-full transition-all md:hidden ${
            analysisActive
              ? "bg-ink text-paper gloss-btn"
              : "glass-input text-muted hover:text-ink"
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
          className="glass-input grid size-9 place-items-center rounded-full text-muted transition-colors hover:text-ink"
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
          <div className="glass-pill absolute right-0 top-full z-40 mt-2 min-w-[148px] rounded-2xl p-1.5">
            <form action={logout}>
              <button
                type="submit"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-rule/40"
              >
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
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Lock ledger
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </header>
  );
}
