"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

export function usePendingPathname() {
  const pathname = usePathname();
  const [state, setState] = useState<{
    pathname: string;
    pendingHref: string | null;
  }>({ pathname, pendingHref: null });

  if (state.pathname !== pathname) {
    setState({ pathname, pendingHref: null });
  }

  const pendingHref = state.pathname === pathname ? state.pendingHref : null;

  return {
    current: pendingHref ?? pathname,
    navigate: (href: string) => setState({ pathname, pendingHref: href }),
  };
}
