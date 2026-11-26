import Link from "next/link";
import type { MDXEntry } from "@/lib/mdx";
import { StretchArrow } from "@/components/stretch-arrow";

function stripDayPrefix(title: string): string {
  return title.replace(/^Day \d+\s*[-:]\s*/, "");
}

function dayLabel(slug: string): string | null {
  const m = slug.match(/^day-(\d+)-/);
  return m ? `Day ${parseInt(m[1], 10)}` : null;
}

/** Previous / next navigation at the end of an article. */
export function ArticleNav({
  prev,
  next,
}: {
  prev: MDXEntry | null;
  next: MDXEntry | null;
}) {
  if (!prev && !next) return null;
  return (
    <nav
      aria-label="Article navigation"
      className="mt-16 pt-8 grid grid-cols-2 gap-6"
      style={{ borderTop: "1px solid var(--border)" }}
    >
      {prev ? (
        <Link
          href={`/articles/${prev.slug}`}
          className="group min-w-0 rounded-[var(--radius-sm)] p-3 -m-3 transition-colors duration-200 ease-out hover:bg-[color:var(--surface-hover)]"
        >
          <span className="meta block mb-1.5">
            <StretchArrow dir="left" size="sm" /> {dayLabel(prev.slug) ?? "Previous"}
          </span>
          <span className="block font-medium text-sm truncate transition-colors duration-200 group-hover:text-[color:var(--accent)]">
            {stripDayPrefix(prev.frontmatter.title)}
          </span>
        </Link>
      ) : (
        <span aria-hidden />
      )}
      {next ? (
        <Link
          href={`/articles/${next.slug}`}
          className="group min-w-0 text-right rounded-[var(--radius-sm)] p-3 -m-3 transition-colors duration-200 ease-out hover:bg-[color:var(--surface-hover)]"
        >
          <span className="meta block mb-1.5">
            {dayLabel(next.slug) ?? "Next"} <StretchArrow size="sm" />
          </span>
          <span className="block font-medium text-sm truncate transition-colors duration-200 group-hover:text-[color:var(--accent)]">
            {stripDayPrefix(next.frontmatter.title)}
          </span>
        </Link>
      ) : (
        <span aria-hidden />
      )}
    </nav>
  );
}
