"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const items = [
  { href: "/", label: "Months" },
  { href: "/add", label: "Add" },
  { href: "/analysis", label: "Analysis" },
];

export function DesktopNav() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const current = pendingHref ?? pathname;

  return (
    <nav aria-label="Primary" className="hidden items-center gap-4 md:flex">
      {items.map((item) => {
        const active =
          item.href === "/"
            ? current === "/" || current.startsWith("/month/")
            : current === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onClick={() => setPendingHref(item.href)}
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
