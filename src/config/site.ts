/**
 * Everything personal lives here. Change these values, drop your own MDX
 * into content/, replace public/me.jpg, and the site is yours.
 */
export const siteConfig = {
  name: "Your Name",
  url: "https://example.com",
  description: "Developer and designer writing about the things I build.",
  author: "Your Name",
  blurb: ["Developer and designer."],
  /** Handwritten note under the portrait on the home page */
  heroNote: "builds it. breaks it.",
  /** Shown when booking is unavailable, and used for the email link */
  email: "hello@example.com",
  /** Cal.com username whose public event types the booking card offers.
   *  Leave empty to hide the "Book a call" section. */
  cal: { username: "" },
  /** GitHub username for the "This week" chart. Leave empty to hide it. */
  github: { username: "" },
  /** PDFs in public/ offered by the "Download CV" menu. Empty hides the button. */
  cvs: [] as { href: string; label: string; hint: string }[],
  /** Articles whose slugs start with day-N- are grouped as a numbered series */
  series: { title: "A topic in 30 days", total: 30 },
  /** Footer "source" link. Point it at your fork, or remove it. */
  sourceUrl: "https://github.com/glorybnat/majdb-site",
  links: {
    github: "https://github.com/yourusername",
    twitter: "https://twitter.com/yourusername",
    linkedin: "https://www.linkedin.com/in/yourusername/",
    all: "/links",
    email: "mailto:hello@example.com",
  },
};

export type SiteConfig = typeof siteConfig;
