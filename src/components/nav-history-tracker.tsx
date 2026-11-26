"use client";
import { usePathname } from "next/navigation";
import { useRef } from "react";

const STACK_KEY = "nav-stack";

function readStack(): string[] {
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeStack(stack: string[]) {
  try {
    sessionStorage.setItem(STACK_KEY, JSON.stringify(stack));
  } catch {
    /* ignore */
  }
}

/** Whether the browser's "back" would land on another page of this site,
 *  as opposed to wherever the tab was before this session started
 *  (external referral, bookmark, direct URL, new tab). */
export function canGoBackInApp(): boolean {
  if (typeof window === "undefined") return false;
  return readStack().length > 1;
}

/** Maintains a pathname stack in sessionStorage that mirrors in-app
 *  navigation. Mounted once at the root layout so it observes every route
 *  change, including ones through pages (like the homepage) that don't
 *  render a BackButton themselves.
 *
 *  The stack update runs directly in the render body (guarded by a ref so
 *  it only fires once per distinct pathname) rather than in an effect, so
 *  it commits before descendant pages/BackButton render in the same pass
 *  and never reads stale data. */
export function NavHistoryTracker() {
  const pathname = usePathname();
  const lastRef = useRef<string | null>(null);

  // Deliberate render-phase write (see the doc comment): it must land before
  // BackButton reads the stack in this same render pass.
  /* eslint-disable react-hooks/refs */
  if (typeof window !== "undefined" && lastRef.current !== pathname) {
    lastRef.current = pathname;
    const stack = readStack();
    const top = stack[stack.length - 1];
    const below = stack[stack.length - 2];
    if (top === pathname) {
      // Remount with no real navigation (e.g. dev fast refresh) — no-op
    } else if (below === pathname) {
      // Navigated back to the page just under the top — pop it
      stack.pop();
      writeStack(stack);
    } else {
      stack.push(pathname);
      writeStack(stack);
    }
  }
  /* eslint-enable react-hooks/refs */

  return null;
}
