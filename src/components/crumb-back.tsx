"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { morphNavigate } from "@/lib/morph-nav";
import { crumbName, type Crumb } from "@/lib/crumb";
import { StretchArrow } from "@/components/stretch-arrow";


/**
 * "← Articles": the back link names the page it returns to. Its label is a
 * shared element with that page's headline, so it grows into the headline
 * on the way back (and the headline shrinks into it on the way down).
 * Always navigates to href rather than history-back: in-page heading
 * anchors (the article TOC) add history entries, so "back" is not always
 * the parent page.
 */
export function CrumbBack({ href, label, crumb }: { href: string; label: string; crumb: Crumb }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      data-morph-handled=""
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        morphNavigate(router, href);
      }}
      className="crumb-back group inline-flex items-center gap-2 text-sm font-medium rounded-[var(--radius-sm)]"
    >
      <StretchArrow dir="left" size="sm" anchor="tip" />
      <span className="crumb-label stretch-text stretch-text-after" style={crumbName(crumb)} data-ascii="skip">
        {label}
      </span>
    </Link>
  );
}
