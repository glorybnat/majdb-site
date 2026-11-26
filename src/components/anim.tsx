import type { PropsWithChildren, ReactNode } from "react";

/*
 * Layout-preserving wrappers. Entrance motion is owned site-wide by the ASCII
 * decode (see site-reveal.tsx); these used to run GSAP fades/staggers, which
 * fought the decode's measurement. They keep their wrapper elements so page
 * layout is unchanged, and accept the old props so call sites stay valid.
 */

export function FadeUp({
  children,
}: PropsWithChildren<{ delay?: number; duration?: number; blur?: number }>) {
  return <div>{children}</div>;
}

export function Stagger({
  children,
}: {
  children: ReactNode;
  stagger?: number;
  delay?: number;
}) {
  return <div>{children}</div>;
}

export function Item({
  children,
}: PropsWithChildren<{ blur?: number; fromX?: number; fromY?: number; duration?: number }>) {
  return <div>{children}</div>;
}

export function SlideGroup({ children }: PropsWithChildren<{ dir?: 1 | -1 }>) {
  return <div>{children}</div>;
}
