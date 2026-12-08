import Link from "next/link";
import { DesktopNav } from "./desktop-nav";
import { ThemeToggle } from "./theme-toggle";
import { authConfigured } from "@/lib/passcode";
import { logout } from "@/app/login/actions";

export function SiteHeader() {
  const locked = authConfigured();

  return (
    <header className="flex items-center justify-between gap-4">
      <Link
        href="/"
        className="text-[15px] font-semibold tracking-[-0.01em] transition-opacity hover:opacity-70"
      >
        Khata
      </Link>
      <div className="flex items-center gap-4">
        <DesktopNav />
        {locked ? (
          <form action={logout}>
            <button
              type="submit"
              className="text-[12.5px] text-muted transition-colors hover:text-ink"
            >
              Lock
            </button>
          </form>
        ) : null}
        <ThemeToggle />
      </div>
    </header>
  );
}
