import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import type { MDXEntry } from "@/lib/mdx";
import { HandNote } from "@/components/sketch";
import { crumbName, type Crumb } from "@/lib/crumb";
import { StretchArrow } from "@/components/stretch-arrow";

/** Section title with a small handwritten aside. */
export function SectionHeading({
  title,
  note,
  action,
  crumb,
  className = "mb-6",
}: {
  title: string;
  note?: string;
  action?: ReactNode;
  /** shares the title with the matching page headline / back link */
  crumb?: Crumb;
  className?: string;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <h2 className="section-title flex items-baseline gap-3 min-w-0">
        <span className="inline-block" style={crumb ? crumbName(crumb) : undefined} data-ascii={crumb ? "skip" : undefined}>
          {title}
        </span>
        {note && (
          <HandNote rotate={-4} className="hidden sm:inline-block text-[1.1rem] translate-y-[-2px]">
            {note}
          </HandNote>
        )}
      </h2>
      {action}
    </div>
  );
}

/** Project card: hairline card, cursor spotlight on the surface and border, a
 *  handwritten note that pokes out on hover. */
export function ProjectCard({
  entry,
  headingLevel = 3,
  cardSlug = false,
}: {
  entry: MDXEntry;
  headingLevel?: 2 | 3;
  cardSlug?: boolean;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const fm = entry.frontmatter;
  return (
    <Link
      href={`/projects/${entry.slug}`}
      className="group card card-concentric ht lift relative flex gap-5 items-start"
      data-card-slug={cardSlug ? entry.slug : undefined}
    >
      {fm.image && (
        <div className="card-thumb hidden sm:block shrink-0 w-36 aspect-[16/10]">
          {/* Shown at 144px: served resized (and as WebP/AVIF) instead of the
              full-size screenshot */}
          <Image src={fm.image} alt="" fill sizes="144px" className="object-cover" />
        </div>
      )}
      <div className="relative min-w-0 py-0.5 flex-1">
        <div className="flex items-baseline justify-between gap-4">
          <H className="font-medium truncate">{fm.title}</H>
          <span className="meta shrink-0">{fm.date}</span>
        </div>
        {fm.description && (
          <p className="text-sm mt-1.5 line-clamp-2" style={{ color: "var(--fg-muted)" }}>
            {fm.description}
          </p>
        )}
      </div>
      <span className="card-cta hand" aria-hidden="true">
        have a look <StretchArrow size="sm" />
      </span>
    </Link>
  );
}

/** Editorial list row: hairline below, title turns accent and an arrow slides in on hover. */
export function SketchRow({
  href,
  lead,
  title,
  trail,
  headingLevel = 3,
  cardSlug,
  leadClassName = "meta shrink-0",
  trailClassName = "meta shrink-0 ml-auto",
}: {
  href: string;
  lead?: ReactNode;
  title: string;
  trail?: ReactNode;
  headingLevel?: 2 | 3;
  cardSlug?: string;
  leadClassName?: string;
  trailClassName?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <li style={{ borderBottom: "1px solid var(--border)" }}>
      <Link
        href={href}
        className="row-link group flex items-baseline gap-4 px-3 -mx-3 py-3.5 rounded-[var(--radius-sm)] transition-colors duration-200 ease-out hover:bg-[color:var(--surface-hover)]"
        data-card-slug={cardSlug}
      >
        {lead !== undefined && <span className={leadClassName}>{lead}</span>}
        <H className="font-medium min-w-0 truncate transition-colors duration-200 group-hover:text-[color:var(--accent)]">
          {title}
        </H>
        {trail !== undefined && <span className={trailClassName}>{trail}</span>}
      </Link>
    </li>
  );
}
