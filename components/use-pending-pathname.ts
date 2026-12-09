"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function usePendingPathname() {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  return {
    current: pendingHref ?? pathname,
    navigate: (href: string) => setPendingHref(href),
  };
}
