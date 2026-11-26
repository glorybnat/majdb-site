import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXContent } from "@/components/mdx-content";
import { getAllSlugs, getEntry, getList } from "@/lib/mdx";
import { ArticleNav } from "@/components/article-nav";
import { extractToc } from "@/lib/toc";
import { TableOfContents } from "@/components/toc";
import { Stagger, Item } from "@/components/anim";
import { FadeUp } from "@/components/anim";
import GradualBlur from "@/components/gradual-blur";
import { RevealImg } from "@/components/media-reveal";
import { ReadingProgress } from "@/components/reading-progress";
import { CrumbBack } from "@/components/crumb-back";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getAllSlugs("articles").map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  try {
  const { slug } = await params;
  const entry = getEntry("articles", slug);
    return {
      title: entry.frontmatter.title,
      description: entry.frontmatter.description,
      openGraph: {
        title: entry.frontmatter.title,
        description: entry.frontmatter.description,
        type: "article",
        url: `/articles/${slug}`,
        images: [
          {
            url: entry.frontmatter.image || "/og-default.png",
            width: 1200,
            height: 630,
            alt: entry.frontmatter.title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: entry.frontmatter.title,
        description: entry.frontmatter.description,
        images: [entry.frontmatter.image || "/og-default.png"],
      },
    };
  } catch {
    return {};
  }
}

export default async function ArticlePage({ params }: Params) {
    const { slug } = await params;
    // Unknown slug: getEntry throws, which becomes a 404
    let entry: ReturnType<typeof getEntry>;
    try {
      entry = getEntry("articles", slug);
    } catch {
      notFound();
    }
    const toc     = extractToc(entry.content);
    const hasToc  = toc.some(i => i.depth === 2 || i.depth === 3);

    // Prev/next: series articles navigate by day number, others by date order
    const all = getList("articles");
    const dayOf = (s: string) => {
      const m = s.match(/^day-(\d+)-/);
      return m ? parseInt(m[1], 10) : null;
    };
    const day = dayOf(slug);
    let prev = null, next = null;
    if (day !== null) {
      prev = all.find((a) => dayOf(a.slug) === day - 1) ?? null;
      next = all.find((a) => dayOf(a.slug) === day + 1) ?? null;
    } else {
      const idx = all.findIndex((a) => a.slug === slug);
      // list is date-descending, so "previous" (older) is idx + 1
      prev = idx >= 0 ? all[idx + 1] ?? null : null;
      next = idx > 0 ? all[idx - 1] : null;
    }
    return (
      <div className="w-full px-4 sm:px-6">
        {/*
          3-column layout at xl+:
            [TOC 224px] [gap 40px] [article max-w-3xl] [gap 40px] [mirror 224px]
          Mirror spacer keeps article visually centred. Below xl: single-column.
          At xl (1280px laptops) the columns are trimmed so the row fits: 208+24+736+24+208 + 48 padding = 1248.
        */}
        <GradualBlur target="page" position="top" height="4rem" strength={1} className="pointer-events-none" />
        <ReadingProgress />

        <div className="xl:flex xl:justify-center xl:gap-6 2xl:gap-10">
          {/* Left TOC */}
          {hasToc && (
            <aside
              className="hidden xl:block w-52 2xl:w-56 shrink-0 sticky top-8 self-start"
              style={{ maxHeight: "calc(100vh - 3rem)", overflowY: "auto", paddingTop: "3.5rem" }}
            >
              <TableOfContents items={toc} />
            </aside>
          )}

          {/* Article content — max-w-3xl, always centred on mobile, fixed-width at xl */}
          <div className="w-full max-w-3xl mx-auto xl:mx-0 xl:shrink-0 xl:w-[46rem] 2xl:w-[48rem] pt-8 pb-32">
            <Stagger>
              <Item>
                <CrumbBack href="/articles" label="Articles" crumb="articles" />
              </Item>
              <Item>
                <h1
                  className="text-3xl md:text-4xl font-semibold tracking-tighter mt-8 mb-3 leading-[1.15]"
                  style={{ textWrap: "balance" }}
                >
                  {entry.frontmatter.title}
                </h1>
              </Item>
              <Item>
                <p className="meta mb-6">
                  {entry.frontmatter.date} · {entry.frontmatter.readingTime}
                </p>
              </Item>
              {entry.frontmatter.tags && entry.frontmatter.tags.length > 0 && (
                <Item>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mb-8">
                    {entry.frontmatter.tags.map((tag) => (
                      <span key={tag} className="meta">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </Item>
              )}
            </Stagger>
            {entry.frontmatter.image && (
              <FadeUp>
                <RevealImg
                  src={entry.frontmatter.image}
                  alt={entry.frontmatter.title}
                  // above the fold: load right away, at high priority
                  loading="eager"
                  fetchPriority="high"
                  className="w-full aspect-[16/9] object-cover mb-10"
                />
              </FadeUp>
            )}
            {/* Reading column stays calm: the decode frames the article
                (title, meta, cover, contents) but never scrambles the body */}
            <div data-ascii="skip">
              <MDXContent source={entry.content} />
            </div>
            <ArticleNav prev={prev} next={next} />
          </div>

          {/* Right mirror spacer — keeps article visually centred when TOC is shown */}
          {hasToc && (
            <div className="hidden xl:block w-52 2xl:w-56 shrink-0" aria-hidden />
          )}
        </div>

        <GradualBlur target="page" position="bottom" height="4rem" strength={1} className="pointer-events-none" />
      </div>
    );
}
