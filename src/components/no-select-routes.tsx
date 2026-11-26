"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Index pages whose text is UI (names, headings, handwritten notes), not
 *  reading material: text selection is turned off there. Detail pages
 *  (an article, a project) stay selectable. Keep in sync with the inline
 *  check in layout.tsx's theme script, which sets it before first paint. */
export const NO_SELECT_ROUTES = ["/", "/links", "/projects", "/articles", "/book", "/uses"];

export function NoSelectRoutes() {
  const pathname = usePathname();
  useEffect(() => {
    const on = NO_SELECT_ROUTES.includes(pathname.replace(/\/$/, "") || "/");
    document.documentElement.toggleAttribute("data-noselect", on);
  }, [pathname]);
  return null;
}
