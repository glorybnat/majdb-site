import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { getList } from "@/lib/mdx";
import { Stagger, Item } from "@/components/anim";
import type { MDXEntry } from "@/lib/mdx";
import { SketchRow } from "@/components/cards";
import { HandNote } from "@/components/sketch";
import { CrumbBack } from "@/components/crumb-back";
import { crumbName } from "@/lib/crumb";

export const metadata = {
  title: "All Articles",
  description: "Writing and notes",
};

const SERIES_TOTAL = siteConfig.series.total;

function dayNumber(slug: string): number | null {
  const m = slug.match(/^day-(\d+)-/);
  return m ? parseInt(m[1], 10) : null;
}

function displayTitle(entry: MDXEntry): string {
  return entry.frontmatter.title.replace(/^Day \d+\s*[-:]\s*/, "");
}

function ArticleRow({ entry, lead }: { entry: MDXEntry; lead: string }) {
  return (
    <SketchRow
      href={`/articles/${entry.slug}`}
      headingLevel={2}
      lead={lead}
      leadClassName="meta shrink-0 min-w-10"
      title={displayTitle(entry)}
      trail={entry.frontmatter.readingTime}
      trailClassName="meta shrink-0 ml-auto hidden sm:inline"
    />
  );
}

export default function ArticlesPage() {
  const list = getList("articles");
  const series = list
    .filter((a) => dayNumber(a.slug) !== null)
    .sort((a, b) => dayNumber(a.slug)! - dayNumber(b.slug)!);
  const rest = list.filter((a) => dayNumber(a.slug) === null);

  return (
    <Container>
      <div className="pt-8 pb-24">
        <Stagger>
          <Item>
            <CrumbBack href="/" label={siteConfig.author} crumb="home" />
          </Item>
          <Item fromY={20}>
            <h1 className="text-3xl font-semibold tracking-tighter mt-8 mb-1">
              <span className="inline-block" style={crumbName("articles")} data-ascii="skip">
                Articles
              </span>
            </h1>
            <p className="meta mb-12">
              {list.length} {list.length === 1 ? "post" : "posts"}
            </p>
          </Item>

          {list.length === 0 && (
            <Item>
              <div className="rounded-[var(--radius)] p-6" style={{ border: "1px solid var(--border)", color: "var(--fg-muted)" }}>
                <p>No articles published yet</p>
              </div>
            </Item>
          )}

          {series.length > 0 && (
            <Item fromY={16}>
              <section className="mb-16">
                <div className="flex items-baseline justify-between mb-2">
                  <h2 className="text-lg font-semibold tracking-tight">
                    <span className="relative inline-block">
                      {siteConfig.series.title}
                    </span>
                  </h2>
                  <span className="meta">
                    {series.length} of {SERIES_TOTAL} published
                  </span>
                </div>
                {/* Series progress rail */}
                <div className="relative mt-4 mb-4">
                  <div className="h-[2px] w-full overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
                    <div
                      className="series-ink h-full rounded-full"
                      style={{ background: "var(--accent)", width: `${Math.min(100, (series.length / SERIES_TOTAL) * 100)}%` }}
                    />
                  </div>
                  <HandNote
                    rotate={-3}
                    className="absolute -top-1 text-[1.05rem]"
                    style={{ left: `min(calc(${Math.min(100, (series.length / SERIES_TOTAL) * 100)}% + 8px), calc(100% - 90px))`, color: "var(--accent)" }}
                  >
                    {SERIES_TOTAL - series.length > 0 ? `← ${SERIES_TOTAL - series.length} to go` : "series complete"}
                  </HandNote>
                </div>
                <ul className="spotlight-list">
                  {series.map((entry) => (
                    <ArticleRow
                      key={entry.slug}
                      entry={entry}
                      lead={String(dayNumber(entry.slug)).padStart(2, "0")}
                    />
                  ))}
                </ul>
              </section>
            </Item>
          )}

          {rest.length > 0 && (
            <Item fromY={16}>
              <section>
                {series.length > 0 && (
                  <h2 className="text-lg font-semibold tracking-tight mb-2">More writing</h2>
                )}
                <ul className="spotlight-list">
                  {rest.map((entry) => (
                    <ArticleRow key={entry.slug} entry={entry} lead={(entry.frontmatter.date ?? "").slice(0, 7)} />
                  ))}
                </ul>
              </section>
            </Item>
          )}
        </Stagger>
      </div>
    </Container>
  );
}
