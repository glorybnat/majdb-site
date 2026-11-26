/**
 * Breadcrumb morph navigation.
 *
 * Client navigations run inside a same-document View Transition, so any two
 * elements that share a `view-transition-name` across the old and new page
 * morph into each other: a page headline ("Articles") shrinks into the back
 * button on the page below it, and grows back out when you return.
 *
 * The transition's update callback resolves once the new route has
 * committed (MorphRouter calls settleMorph on pathname change), with a
 * failsafe so a slow or failed navigation never freezes the page.
 */

type Router = { push: (href: string) => void };

let settle: (() => void) | null = null;

/** Called by MorphRouter in a layout effect once the new route is committed. */
export function settleMorph() {
  settle?.();
  settle = null;
}

function canMorph() {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function morphNavigate(router: Router, href: string) {
  const go = () => router.push(href);
  if (!canMorph()) return go();
  settle?.(); // a previous transition still pending: let it finish now
  document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const t = setTimeout(() => {
          settle = null;
          resolve();
        }, 1200);
        settle = () => {
          clearTimeout(t);
          resolve();
        };
        go();
      })
  );
}
