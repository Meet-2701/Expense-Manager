"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const items = [
  {
    href: "/",
    label: "Months",
    icon: (
      <svg
        aria-hidden
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    href: "/add",
    label: "Add",
    icon: (
      <svg
        aria-hidden
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
];

export function TabBar() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  if (pathname === "/login") return null;

  const current = pendingHref ?? pathname;

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-4 left-4 z-30 md:hidden"
    >
      <ul className="glass-pill grid grid-cols-2 gap-1 rounded-full p-1.5">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? current === "/" || current.startsWith("/month/")
              : current === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch={true}
                onClick={() => setPendingHref(item.href)}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 min-w-[70px] flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[11px] font-medium transition-all duration-100 active:scale-[0.95] ${
                  active
                    ? "bg-ink text-paper gloss-btn"
                    : "text-muted hover:text-ink"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
