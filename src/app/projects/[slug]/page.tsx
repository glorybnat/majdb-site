import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/container";
import { MDXContent } from "@/components/mdx-content";
import { getAllSlugs, getEntry } from "@/lib/mdx";
import { Stagger, Item } from "@/components/anim";
import { FadeUp } from "@/components/anim";
import GradualBlur from "@/components/gradual-blur";
import { IconExternal, IconGitHub } from "@/components/icons";
import { PageEnterFromCard } from "@/components/page-enter-from-card";
import { CrumbBack } from "@/components/crumb-back";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getAllSlugs("projects").map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  try {
    const { slug } = await params;
    const entry = getEntry("projects", slug);
    return {
      title: entry.frontmatter.title,
      description: entry.frontmatter.description,
      openGraph: {
        title: entry.frontmatter.title,
        description: entry.frontmatter.description,
        type: "article",
        url: `/projects/${slug}`,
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

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  // Unknown slug: getEntry throws, which becomes a 404
  let entry: ReturnType<typeof getEntry>;
  try {
    entry = getEntry("projects", slug);
  } catch {
    notFound();
  }
    return (
      <Container>
        <GradualBlur target="page" position="top" height="4rem" strength={1} className="pointer-events-none" />
        <div className="pt-8 pb-32">
          <Stagger>
            <Item>
              <CrumbBack href="/projects" label="Projects" crumb="projects" />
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
              <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
                <span className="meta">
                  {entry.frontmatter.date}
                </span>
                {(entry.frontmatter.repo || entry.frontmatter.external) && (
                  <div className="flex items-center gap-3">
                    {entry.frontmatter.repo && (
                      <a
                        href={entry.frontmatter.repo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pressable inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-[var(--radius-sm)]"
                        style={{ border: "1px solid var(--border)", background: "var(--surface)", color: "var(--foreground)" }}
                      >
                        <IconGitHub style={{ width: 13, height: 13 }} />
                        Repo
                      </a>
                    )}
                    {entry.frontmatter.external && (
                      <a
                        href={entry.frontmatter.external}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pressable inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-[var(--radius-sm)]"
                        style={{ border: "1px solid var(--border)", background: "var(--surface)", color: "var(--foreground)" }}
                      >
                        Visit
                        <IconExternal style={{ width: 13, height: 13 }} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </Item>
            {entry.frontmatter.tags && entry.frontmatter.tags.length > 0 && (
              <Item>
                <div className="flex flex-wrap gap-x-3 gap-y-1 -mt-4 mb-8">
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
            <PageEnterFromCard
              src={entry.frontmatter.image}
              alt={entry.frontmatter.title}
              content="projects"
              slug={slug}
            />
          )}
          <FadeUp>
            <MDXContent source={entry.content} />
          </FadeUp>
        </div>
        <GradualBlur target="page" position="bottom" height="4rem" strength={1} className="pointer-events-none" />
      </Container>
    );
}
