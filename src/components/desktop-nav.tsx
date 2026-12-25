"use client";

import Link from "next/link";
import { usePendingPathname } from "./use-pending-pathname";

const items = [
  { href: "/", label: "Months" },
  { href: "/add", label: "Add" },
  { href: "/analysis", label: "Analysis" },
];

export function DesktopNav() {
  const { current, navigate } = usePendingPathname();

  return (
    <nav aria-label="Primary" className="hidden items-center gap-4 md:flex">
      {items.map((item) => {
        const active =
          item.href === "/"
            ? current === "/" ||
              current.startsWith("/month/") ||
              current.startsWith("/group/")
            : current === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onClick={() => navigate(item.href)}
            aria-current={active ? "page" : undefined}
            className={`text-[13px] transition-colors ${
              active
                ? "font-medium text-ink underline decoration-2 underline-offset-[6px]"
                : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
