# majdb-site

![Open Graph default](public/og-default.png)

The open-source version of the design behind [majdb.com](https://majdb.com): a personal site for articles, projects, certifications, links and the tools you use. Fork it, put your details in one config file, add your own MDX, and deploy. You don't need a database or a CMS.

## What's in the design

- **Live grainy background.** A WebGL light field with film grain. It drifts slowly, leans toward the pointer, and follows the light and dark themes.
- **First-visit intro.** Your portrait and name decode in from an ASCII skeleton. Then each letter of the name flies into the hero on its own.
- **Hand-drawn details.** Handwritten notes (Caveat) and sketched arrows that draw themselves in. A footer signature traced from your name.
- **Squircle corners everywhere** (CSS `corner-shape`, where the browser supports it). Card thumbnails use concentric corners, so the gap at the corner equals the gap along the sides.
- **Book a call.** A Cal.com booking flow drawn in the site's own UI, with time zone handling and a server-side API proxy.
- **This week.** Your last seven days of GitHub contributions as a dithered area chart.
- **Tech I use.** A draggable marquee of stickers and a `/uses` page, both driven from one list.
- **Reading.** A table of contents, a reading progress bar, code blocks with a copy button and syntax highlighting (Shiki), callouts, and a progress rail for numbered article series.
- **Motion.** Cards morph between pages, a cursor spotlight follows the pointer on cards, and every animation respects `prefers-reduced-motion`.
- **Light, dark and system themes.** No flash on load.

## Make it yours

Almost everything personal lives in [`src/config/site.ts`](src/config/site.ts):

| Setting | What it does |
| --- | --- |
| `name`, `author`, `url`, `description`, `blurb` | Your name, domain and the line under your name |
| `heroNote` | The handwritten note under your portrait |
| `links` | Social links: the icons in the hero and the `/links` page (any keys you like) |
| `email` | Shown when booking is unavailable |
| `github.username` | Turns on the "This week" GitHub chart. Leave it empty to hide the chart |
| `cal.username` | Turns on "Book a call" using your public Cal.com event types. Leave it empty to hide booking |
| `cvs` | PDFs in `public/` offered by the "Download CV" menu. Leave it empty to hide the button |
| `series` | Title and length of a numbered series (articles named `day-N-...`) |
| `sourceUrl` | The footer "source" link |

Then replace these files:

- `public/me.jpg`: your portrait. The site's accent colour is sampled from it at build time.
- `public/og-default.png`: the default social card (1200×630).
- `src/config/stack.ts`: the tools you use. Each item takes either an icon from `react-icons` or an image in `public/stack/`.
- **Signature:** run `node scripts/generate-signature-path.mjs "your name" > src/components/signature-path.ts` to set your name in a script font. The footer then traces it. With no signature, nothing is drawn.

## Content

```
content/
  articles/        # MDX posts
  projects/        # MDX project pages
  certifications/  # MDX certificates (optional)
```

Frontmatter:

```yaml
title: My Post Title
description: Optional short summary
date: 2025-09-16
tags: [nextjs, mdx]
draft: false                  # optional, hides the entry
image: /my-image.png          # optional, also used for social cards
repo: https://github.com/...  # projects, optional
external: https://...         # projects, optional live link
```

Certifications take `title`, `issuer`, `issueDate`, `expirationDate`, `credentialId`, `verifyUrl`, `image` and `skills`.

## Environment variables

All of them are optional.

| Variable | Purpose |
| --- | --- |
| `CAL_API_KEY` | Sent to Cal.com for higher rate limits (public event types work without it) |
| `NEXT_PUBLIC_UMAMI_ID` | Your Umami website ID, to turn on Umami analytics |

## Development

Requires Node 20 or newer.

```bash
git clone https://github.com/glorybnat/majdb-site.git
cd majdb-site
npm install
npm run dev
```

```bash
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run build      # Production build
```

Deploy anywhere that runs Next.js. Vercel works with no configuration.

## License

MIT. See [LICENSE](LICENSE).
