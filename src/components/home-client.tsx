"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Stagger, Item, FadeUp } from "@/components/anim";
import { NavLink } from "@/components/nav-link";
import { CertificationsGrid } from "@/components/certifications-grid";
import { IconButton } from "@/components/icon-button";
import type { MDXEntry, CertEntry } from "@/lib/mdx";
import type { SiteConfig } from "@/config/site";
import { IconGitHub, IconTwitter, IconLinkedIn } from "./icons";
import { Signature } from "@/components/signature";
import { storeTransition, storeHomeCards, rectOf } from "@/lib/page-transition";
import { HomeIntro } from "@/components/home-intro";
import { deferNextReveal } from "@/components/site-reveal";
import { HandNote, SketchArrow } from "@/components/sketch";
import { ProjectCard, SectionHeading, SketchRow } from "@/components/cards";
import { CvMenu } from "@/components/cv-menu";
import { GithubWeek } from "@/components/github-week";
import type { Day } from "@/lib/github";
import { crumbName } from "@/lib/crumb";
import { morphNavigate } from "@/lib/morph-nav";
import { StackMarquee } from "@/components/stack-marquee";
import { BookingCard } from "@/components/booking-card";
import type { CalEvent } from "@/lib/cal";
import { stack, stackCount } from "@/config/stack";
import { StretchArrow } from "@/components/stretch-arrow";

gsap.registerPlugin(useGSAP);

function prefersReduced() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Once per session, never with reduced motion. On a hard load of "/" the
 *  head script has already set `html.intro` so the skeleton paints from the
 *  server HTML; on a client navigation to "/" it is set here, before paint. */
function shouldPlayIntro(): boolean {
  if (prefersReduced()) return false;
  try {
    if (sessionStorage.getItem("intro-shown")) return false;
    sessionStorage.setItem("intro-shown", "1");
  } catch {
    return false;
  }
  return true;
}

const useClientEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function HomeClient({
  projects,
  articles,
  certs,
  events,
  week,
  site,
}: {
  events: CalEvent[];
  /** last 7 days of GitHub contributions (null if GitHub was unreachable) */
  week: Day[] | null;
  projects: MDXEntry[];
  articles: MDXEntry[];
  certs: CertEntry[];
  site: SiteConfig;
}) {
  const router = useRouter();
  const projectsListRef = useRef<HTMLUListElement>(null);
  const articlesListRef = useRef<HTMLUListElement>(null);

  const collectCardRects = (ul: HTMLUListElement | null) =>
    ul
      ? Array.from(ul.querySelectorAll<HTMLElement>("[data-card-slug]")).map((el) => ({
          slug: el.dataset.cardSlug!,
          rect: rectOf(el),
        }))
      : [];

  const handleAllProjects = (e: React.MouseEvent) => {
    e.preventDefault();
    const cards = collectCardRects(projectsListRef.current);
    storeHomeCards({ content: "projects", cards });
    storeTransition({ kind: "to-list", content: "projects", cards });
    morphNavigate(router, "/projects");
  };

  const handleAllArticles = (e: React.MouseEvent) => {
    e.preventDefault();
    const cards = collectCardRects(articlesListRef.current);
    storeHomeCards({ content: "articles", cards });
    storeTransition({ kind: "to-list", content: "articles", cards });
    morphNavigate(router, "/articles");
  };

  const driftRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const heroPicRef = useRef<HTMLDivElement>(null);
  const heroNameRef = useRef<HTMLSpanElement>(null);
  const introStartedRef = useRef(false);
  // "pending" renders the intro markup (so its skeleton is in the server HTML);
  // the first layout effect settles it to "play" or "off" before paint.
  const [intro, setIntro] = useState<"pending" | "play" | "off">("pending");

  useClientEffect(() => {
    // StrictMode re-runs this; the second run must not see the fresh flag
    if (introStartedRef.current) return;
    introStartedRef.current = true;
    if (shouldPlayIntro()) {
      // The intro always opens at the top: drop any hash and any restored
      // scroll position, or the letters would fly to an off-screen hero
      if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
      history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      document.documentElement.classList.add("intro");
      deferNextReveal();
      setIntro("play");
    } else {
      document.documentElement.classList.remove("intro");
      setIntro("off");
    }
  }, []);

  const finishIntro = () => {
    document.documentElement.classList.remove("intro");
    if (sectionRef.current) gsap.set(sectionRef.current, { clearProps: "opacity" });
    setIntro("off");
  };

  // Portrait drift: the portrait leans a few px toward the pointer
  useGSAP(() => {
    if (prefersReduced()) return;
    const el = driftRef.current;
    if (!el) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      xTo(dx * 8);
      yTo(dy * 8);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // "Book a call" glides to the booking card instead of jumping
  const scrollToBook = (e: React.MouseEvent) => {
    const el = document.getElementById("book");
    if (!el) return;
    e.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Not written to the URL: a reload of "/#book" would jump past the hero
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };

  const socials = [
    { href: site.links.github,   label: "GitHub",   Icon: IconGitHub },
    { href: site.links.twitter,  label: "Twitter",  Icon: IconTwitter },
    { href: site.links.linkedin, label: "LinkedIn", Icon: IconLinkedIn },
  ] as const;

  return (
    <>
      {/* ── Page content: decoded in by the site-wide ASCII reveal ─────── */}
      {intro !== "off" && (
        <HomeIntro
          author={site.author}
          heroPicRef={heroPicRef}
          heroNameRef={heroNameRef}
          sectionRef={sectionRef}
          onDone={finishIntro}
        />
      )}
      <section ref={sectionRef} className="home-section pt-10 md:pt-16 pb-24">
        {/* ── Hero: asymmetric split ─────────────────────────────── */}
        <div id="hero" className="flex flex-col-reverse md:flex-row md:items-center justify-between gap-6 md:gap-12 mb-14 md:mb-20">
          <div className="min-w-0">
            <h1 className="hero-name font-semibold leading-[0.95]">
              <span className="relative inline-block">
                <span
                  ref={heroNameRef}
                  className="inline-block"
                  style={crumbName("home")}
                  data-ascii="skip"
                >
                  {site.author}
                </span>
              </span>
            </h1>
            <p className="mt-3 text-base" style={{ color: "var(--fg-muted)" }}>
              {site.blurb[0]}
            </p>

            <Stagger>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {socials.map(({ href, label, Icon }) => (
                  <Item key={label}>
                    <IconButton href={href} label={label}>
                      <Icon style={{ width: 18, height: 18 }} />
                    </IconButton>
                  </Item>
                ))}
                <Item>
                  <NavLink
                    href={site.links.all}
                    className="meta link-draw inline-flex items-center gap-2 ml-1"
                  >
                    <span className="stretch-text">All links</span> <StretchArrow anchor="tip" />
                  </NavLink>
                </Item>
              </div>
              <Item>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {events.length > 0 && (
                  <a href="#book" className="btn-book" onClick={scrollToBook}>
                    {/* calendar: slides out left on hover, the arrow slides in from the right */}
                    <svg className="btn-book-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3.5" y="5" width="17" height="15" rx="3" />
                      <path d="M8 3v4M16 3v4M3.5 10h17" />
                      <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" strokeWidth="2.4" />
                    </svg>
                    <span className="btn-book-label">Book a call</span>
                    <svg className="btn-book-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4.5 12h13.25M12.75 5.25 19.5 12l-6.75 6.75" />
                    </svg>
                  </a>
                  )}
                  {site.cvs.length > 0 && <CvMenu />}
                </div>
              </Item>
            </Stagger>
          </div>

          <div ref={heroPicRef} className="relative shrink-0 self-start md:self-auto" data-ascii={intro === "play" ? "skip" : undefined}>
            {intro === "off" && (
              <>
                {/* Mobile: note to the right, arrow pointing back at the photo */}
                <span className="md:hidden absolute left-full top-1/2 -translate-y-1/2 ml-2 flex items-center gap-1" aria-hidden="true">
                  <SketchArrow w={44} h={30} from={[40, 12]} to={[5, 15]} bend={0.35} wobble={0} seed="hero-arrow-m" delay={700} />
                  <HandNote rotate={-6} className="text-[1.25rem]">{site.heroNote}</HandNote>
                </span>
                {/* Desktop: note under the photo; the arrow leaves from the start
                    of the words, curls left and up, and points into the photo */}
                <span className="hidden md:flex absolute top-full right-2 mt-1 items-start gap-0.5" aria-hidden="true">
                  <SketchArrow w={46} h={40} from={[43, 33]} to={[36, 3]} bend={-0.7} wobble={0} seed="hero-arrow" delay={700} />
                  <HandNote rotate={-5} className="mt-5 text-[1.3rem]">{site.heroNote}</HandNote>
                </span>
              </>
            )}
            <div ref={driftRef} className="relative will-change-transform">
              <Image
                src="/me.jpg"
                alt={`Portrait of ${site.author}`}
                width={160}
                height={160}
                className="rounded-[var(--radius)] w-28 h-28 md:w-40 md:h-40 object-cover"
                style={{ boxShadow: "0 0 0 1px var(--border-strong), 0 12px 40px hsl(var(--shadow-tint) / 0.12)" }}
                priority
              />
            </div>
          </div>
        </div>

          <Stagger>
            <div className="space-y-14 md:space-y-20">
              {/* ── Projects: image row cards ─────────────────────── */}
              <section id="projects" className="home-anchor">
                <FadeUp>
                  <SectionHeading
                    title="Projects"
                    crumb="projects"
                    note="things I've shipped"
                    className="mb-7"
                    action={
                      <Link
                        href="/projects"
                        onClick={handleAllProjects}
                        data-morph-handled=""
                        className="meta link-draw inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span className="stretch-text">All projects</span> <StretchArrow anchor="tip" />
                      </Link>
                    }
                  />
                </FadeUp>
                {projects.length === 0 ? (
                  <Item fromY={20} duration={0.18}>
                    <div className="rounded-[var(--radius)] p-6" style={{ border: "1px solid var(--border)", color: "var(--fg-muted)" }}>
                      <p>No projects published yet</p>
                    </div>
                  </Item>
                ) : (
                  <Stagger delay={0.05}>
                    <ul ref={projectsListRef} className="spotlight-list space-y-5">
                      {projects.map((p) => (
                        <Item key={p.slug} fromY={16}>
                          <li>
                            <ProjectCard entry={p} cardSlug />
                          </li>
                        </Item>
                      ))}
                    </ul>
                  </Stagger>
                )}
              </section>

              {/* ── This week: last 7 days on GitHub, dithered ─────── */}
              {week && (
                <section id="this-week" className="home-anchor">
                  <FadeUp>
                    <SectionHeading title="This week" note="on GitHub" className="mb-6" />
                  </FadeUp>
                  <FadeUp>
                    <GithubWeek days={week} profile={site.links.github} />
                  </FadeUp>
                </section>
              )}

              {/* ── Writing: editorial hairline rows ──────────────── */}
              <section id="writing" className="home-anchor">
                <FadeUp>
                  <SectionHeading
                    title="Writing"
                    note="notes from the terminal"
                    className="mb-3"
                    action={
                      <Link
                        href="/articles"
                        onClick={handleAllArticles}
                        data-morph-handled=""
                        className="meta link-draw inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span className="stretch-text">All articles</span> <StretchArrow anchor="tip" />
                      </Link>
                    }
                  />
                </FadeUp>
                {articles.length === 0 ? (
                  <Item>
                    <div className="rounded-[var(--radius)] p-6" style={{ border: "1px solid var(--border)", color: "var(--fg-muted)" }}>
                      <p>No articles published yet</p>
                    </div>
                  </Item>
                ) : (
                  <Stagger delay={0.05}>
                    <ul ref={articlesListRef} className="spotlight-list">
                      {articles.map((a) => (
                        <Item key={a.slug} fromY={12}>
                          <SketchRow
                            href={`/articles/${a.slug}`}
                            cardSlug={a.slug}
                            lead={a.frontmatter.date}
                            leadClassName="meta shrink-0 hidden sm:inline w-24"
                            title={a.frontmatter.title}
                            trail={a.frontmatter.readingTime}
                          />
                        </Item>
                      ))}
                    </ul>
                  </Stagger>
                )}
              </section>

              {/* ── Tech I use: favourite tools as pen-drawn chips ── */}
              <section id="stack" className="home-anchor">
                <FadeUp>
                  <SectionHeading
                    title="Tech I use"
                    note="tools I love"
                    className="mb-3"
                    action={
                      <NavLink href="/uses" className="meta link-draw inline-flex items-center gap-2">
                        <span className="stretch-text">All {stackCount} tools</span> <StretchArrow anchor="tip" />
                      </NavLink>
                    }
                  />
                </FadeUp>
                <StackMarquee groups={stack} />
              </section>

              {/* ── Certifications ────────────────────────────────── */}
              {certs.length > 0 && (
                <section id="certifications" className="home-anchor">
                  <FadeUp>
                    <SectionHeading
                      title="Certifications"
                      note="the paper trail"
                      className="mb-7"
                      action={
                        <NavLink href="/certifications" className="meta link-draw inline-flex items-center gap-2">
                          <span className="stretch-text">View all</span> <StretchArrow anchor="tip" />
                        </NavLink>
                      }
                    />
                  </FadeUp>
                  <FadeUp>
                    <CertificationsGrid certs={certs} />
                  </FadeUp>
                </section>
              )}

              {/* ── Book a call: Cal.com booking in the site's own UI ── */}
              {events.length > 0 && (
              <section id="book" className="home-anchor">
                <FadeUp>
                  <SectionHeading
                    title="Book a call"
                    note="about a project, or anything else"
                    className="mb-7"
                  />
                </FadeUp>
                <FadeUp>
                  <BookingCard events={events} />
                </FadeUp>
              </section>
              )}
            </div>

            {/* ── Footer ────────────────────────────────────────── */}
            <footer className="mt-28 pb-4 flex flex-col items-center gap-4">
              <HandNote rotate={-3} className="text-[1.3rem]">thanks for scrolling this far</HandNote>
              <Signature />
              {site.sourceUrl && (
              <a
                href={site.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="meta link-draw"
                style={{ color: "var(--fg-muted)" }}
              >
                source
              </a>
              )}
            </footer>
          </Stagger>
      </section>
    </>
  );
}
