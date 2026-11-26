import type { IconType } from "react-icons";
import {
  SiAlacritty,
  SiArchlinux,
  SiBurpsuite,
  SiClerk,
  SiDrizzle,
  SiExpo,
  SiFigma,
  SiGreensock,
  SiLinear,
  SiApple,
  SiNextdotjs,
  SiObsidian,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiRaycast,
  SiReact,
  SiRedis,
  SiResend,
  SiSupabase,
  SiTailwindcss,
  SiTauri,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
} from "react-icons/si";
import { VscVscode } from "react-icons/vsc";

/**
 * "Tech I use": the /uses page and the home preview both read this file.
 * To add a tool, append an item to a group. No icon? Leave `icon` out and a
 * hand-drawn monogram is used. `fav: true` puts it in the home-page preview.
 */
export type StackItem = {
  name: string;
  /** one line: what it is / what it's for */
  note: string;
  href?: string;
  icon?: IconType;
  /** logo image in /public (used when there is no react-icons glyph) */
  img?: string;
  /** monogram when there is no icon (defaults to the first letters) */
  mono?: string;
  fav?: boolean;
  /** something I made myself */
  mine?: boolean;
};

export type StackGroup = {
  id: string;
  title: string;
  /** handwritten margin note next to the heading */
  aside: string;
  items: StackItem[];
};

/** An example stack: replace it with the tools you actually use. Items take
 *  either an `icon` (react-icons) or an `img` (a file in public/stack/). */
export const stack: StackGroup[] = [
  {
    id: "build",
    title: "Building",
    aside: "what the sites are made of",
    items: [
      { name: "Next.js", note: "The framework behind almost every site I ship", href: "https://nextjs.org", icon: SiNextdotjs, fav: true },
      { name: "React", note: "UI on the web, and on phones through React Native", href: "https://react.dev", icon: SiReact },
      { name: "TypeScript", note: "Types everywhere, front to back", href: "https://www.typescriptlang.org", icon: SiTypescript, fav: true },
      { name: "Tailwind CSS", note: "Styling straight in the markup", href: "https://tailwindcss.com", icon: SiTailwindcss, fav: true },
      { name: "GSAP", note: "Scroll and page motion, including this site's", href: "https://gsap.com", icon: SiGreensock, fav: true },
      { name: "Three.js", note: "WebGL heroes and 3D scenes", href: "https://threejs.org", icon: SiThreedotjs, fav: true },
      { name: "Lenis", note: "Smooth scrolling that keeps native feel", href: "https://lenis.dev", img: "/stack/lenis.png" },
      { name: "Expo", note: "React Native apps for Android and iOS", href: "https://expo.dev", icon: SiExpo },
      { name: "Tauri", note: "Small native desktop apps from web code", href: "https://tauri.app", icon: SiTauri },
    ],
  },
  {
    id: "data",
    title: "Data & infra",
    aside: "where it lives",
    items: [
      { name: "PostgreSQL", note: "The default database", href: "https://www.postgresql.org", icon: SiPostgresql },
      { name: "Supabase", note: "Postgres, auth and realtime in one place", href: "https://supabase.com", icon: SiSupabase, fav: true },
      { name: "Prisma", note: "ORM and migrations", href: "https://www.prisma.io", icon: SiPrisma },
      { name: "Drizzle", note: "SQL-shaped ORM when I want to stay close to the query", href: "https://orm.drizzle.team", icon: SiDrizzle },
      { name: "Redis", note: "Caching, rate limits and queues", href: "https://redis.io", icon: SiRedis },
      { name: "Vercel", note: "Hosting and deploys", href: "https://vercel.com", icon: SiVercel, fav: true },
      { name: "Resend", note: "Transactional email", href: "https://resend.com", icon: SiResend },
      { name: "Clerk", note: "Drop-in auth", href: "https://clerk.com", icon: SiClerk },
    ],
  },
  {
    id: "break",
    title: "Breaking",
    aside: "the other half of the job",
    items: [
      { name: "Burp Suite", note: "Intercept, replay and poke at every request", href: "https://portswigger.net/burp", icon: SiBurpsuite, fav: true },
      { name: "Postman", note: "Map and test APIs by hand", href: "https://www.postman.com", icon: SiPostman },
    ],
  },
  {
    id: "daily",
    title: "Daily setup",
    aside: "where I spend the day",
    items: [
      { name: "macOS", note: "Main machine", href: "https://www.apple.com/macos/", icon: SiApple },
      { name: "Arch Linux", note: "The other machine, set up my way", href: "https://archlinux.org", icon: SiArchlinux, fav: true },
      { name: "VS Code", note: "Editor", href: "https://code.visualstudio.com", icon: VscVscode, fav: true },
      { name: "Alacritty", note: "Fast GPU terminal", href: "https://alacritty.org", icon: SiAlacritty },
      { name: "Raycast", note: "Launcher, snippets, everything on a hotkey", href: "https://www.raycast.com", icon: SiRaycast, fav: true },
      { name: "Linear", note: "Issues and planning", href: "https://linear.app", icon: SiLinear },
      { name: "Obsidian", note: "Notes, linked and searchable", href: "https://obsidian.md", icon: SiObsidian, fav: true },
      { name: "Figma", note: "Designs before code", href: "https://www.figma.com", icon: SiFigma, fav: true },
    ],
  },
];

export const favourites = stack.flatMap((g) => g.items.filter((i) => i.fav));
export const stackCount = stack.reduce((n, g) => n + g.items.length, 0);
