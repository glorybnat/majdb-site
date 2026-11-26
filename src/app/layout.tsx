import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import { Caveat, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { Analytics } from "@vercel/analytics/next";
import { SiteReveal } from "@/components/site-reveal";
import { ThemeToggle } from "@/components/theme-toggle";
import { DitherBg } from "@/components/dither-bg";
import { HalftoneSpot } from "@/components/halftone-spot";
import { NavHistoryTracker } from "@/components/nav-history-tracker";
import { NoSelectRoutes } from "@/components/no-select-routes";
import { MorphRouter } from "@/components/morph-router";
import { getPortraitAccent } from "@/lib/portrait-accent";

/** Geist Pixel Square (from the geist package), loaded on its own: importing
 *  geist/font/pixel declares and preloads all five pixel styles on every
 *  page. Only the 404 page uses it, so it is not preloaded either. */
const GeistPixelSquare = localFont({
  src: "../fonts/GeistPixel-Square.woff2",
  variable: "--font-geist-pixel-square",
  weight: "500",
  preload: false,
  fallback: ["Geist Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  adjustFontFallback: false,
});

/** Handwriting voice for margin notes, labels and annotations. */
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", display: "swap" });
/** Type: Instrument Serif for headlines, Instrument Sans for text (a matched
 *  pair), Geist Mono for meta and code, Caveat for the handwritten notes. */
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

/** Injected synchronously before first paint — prevents any theme flash.
 *  Priority: localStorage (light|dark) > OS preference. Default: system.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=document.documentElement;d.classList.add('js');var np=location.pathname;if(np.length>1&&np.charAt(np.length-1)==='/')np=np.slice(0,-1);if(['/','/links','/projects','/articles','/book','/uses'].indexOf(np)>-1)d.setAttribute('data-noselect','');try{if(location.pathname==='/'&&!sessionStorage.getItem('intro-shown')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('intro');}catch(e){}if(t==='dark'){d.setAttribute('data-theme','dark');}else if(t==='light'){d.setAttribute('data-theme','light');}else{d.setAttribute('data-theme',window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}}catch(e){}})();`;

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  robots: { index: true, follow: true },
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    images: [
      { url: "/og-default.png", width: 1200, height: 630, alt: siteConfig.description },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: ["/og-default.png"],
    creator: siteConfig.author,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon-192.ico", sizes: "192x192", type: "image/x-icon" },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Accent colour sampled from the portrait (public/me.jpg) at build time
  const accent = await getPortraitAccent();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Blocking script — runs before CSS/paint; no theme flash ever */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <style id="portrait-accent" dangerouslySetInnerHTML={{ __html: accent.css }} />
        {process.env.NEXT_PUBLIC_UMAMI_ID && (
          <script defer src="https://cloud.umami.is/script.js" data-website-id={process.env.NEXT_PUBLIC_UMAMI_ID}></script>
        )}
      </head>
      <body className={`${sans.variable} ${display.variable} ${GeistMono.variable} ${GeistPixelSquare.variable} ${hand.variable} antialiased`}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <DitherBg />
        <HalftoneSpot />
        <NavHistoryTracker />
        <NoSelectRoutes />
        <MorphRouter />
        <SiteReveal>{children}</SiteReveal>
        <ThemeToggle />
        <Analytics />
      </body>
    </html>
  );
}
