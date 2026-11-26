"use client";
import Link, { LinkProps } from "next/link";
import type { CSSProperties, PropsWithChildren } from "react";

export function NavLink(props: PropsWithChildren<LinkProps & { className?: string; style?: CSSProperties }>) {
  const { children, ...rest } = props;
  return (
    <Link {...rest}>
      {children}
    </Link>
  );
}
