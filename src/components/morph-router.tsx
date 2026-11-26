"use client";
import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { morphNavigate, settleMorph } from "@/lib/morph-nav";

/**
 * Mounted once in the root layout.
 *  - Settles the pending View Transition as soon as the new route commits.
 *  - Routes every plain internal link click through morphNavigate, so list
 *    pages (article rows, project cards) need no changes to morph.
 * Links that run their own navigation carry data-morph-handled.
 */
export function MorphRouter() {
  const pathname = usePathname();
  const router = useRouter();

  useLayoutEffect(() => {
    settleMorph();
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.hasAttribute("data-morph-handled") || a.hasAttribute("download")) return;
      if (a.target && a.target !== "_self") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // in-page anchors, same page
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return; // files like the CV PDFs
      e.preventDefault();
      morphNavigate(router, url.pathname + url.search + url.hash);
    };
    // capture: runs before next/link's own handler, which then sees defaultPrevented
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
