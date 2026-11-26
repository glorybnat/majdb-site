"use client";
import * as React from "react";
import Link from "next/link";
import {
  IconGitHub,
  IconTwitter,
  IconLinkedIn,
  IconMail,
  IconExternal,
  IconInstagram,
  IconMedium,
  IconWhatsApp,
} from "@/components/icons";
import { HandNote } from "@/components/sketch";
import { StretchArrow } from "@/components/stretch-arrow";

type LinkItem = {
  key: string;
  href: string;
  label: string;
  handle: string;
  kind: "external" | "internal" | "email";
};

const PRETTY: Record<string, string> = {
  github: "GitHub",
  twitter: "X / Twitter",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  medium: "Medium",
  whatsapp: "WhatsApp",
  bracken: "Bracken",
  email: "Email",
};

const ORDER = ["github", "linkedin", "twitter", "instagram", "medium", "whatsapp"];

function iconFor(item: LinkItem) {
  const k = item.key.toLowerCase();
  if (item.kind === "email") return <IconMail />;
  if (k.includes("github")) return <IconGitHub />;
  if (k.includes("twitter") || k === "x") return <IconTwitter />;
  if (k.includes("linkedin")) return <IconLinkedIn />;
  if (k.includes("instagram")) return <IconInstagram />;
  if (k.includes("medium")) return <IconMedium />;
  if (k.includes("whatsapp")) return <IconWhatsApp />;
  return <IconExternal />;
}

function toItems(input: Record<string, string>): LinkItem[] {
  return Object.entries(input)
    .filter(([k]) => k !== "all")
    .map(([key, href]) => {
      const kind: LinkItem["kind"] = href.startsWith("mailto:") ? "email" : href.startsWith("/") ? "internal" : "external";
      const handle =
        kind === "email"
          ? href.replace(/^mailto:/, "")
          : href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
      return { key, href, kind, handle, label: PRETTY[key] ?? key.charAt(0).toUpperCase() + key.slice(1) };
    });
}

function Row({ item }: { item: LinkItem }) {
  const inner = (
    <>
      <span className="links-icon">{iconFor(item)}</span>
      <span className="min-w-0">
        <span className="block font-medium">{item.label}</span>
        <span className="links-handle">{item.handle}</span>
      </span>
      <StretchArrow className="ml-auto" />
    </>
  );
  return (
    <li>
      {item.kind === "internal" ? (
        <Link href={item.href} className="links-row ht">
          {inner}
        </Link>
      ) : (
        <a
          href={item.href}
          target={item.kind === "external" ? "_blank" : undefined}
          rel={item.kind === "external" ? "noopener noreferrer" : undefined}
          className="links-row ht"
        >
          {inner}
        </a>
      )}
    </li>
  );
}

/** Email card: opens the mail app, with a separate one-click copy. */
function EmailCard({ email }: { email: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };
  return (
    <div className="links-feature ht">
      <a href={`mailto:${email}`} className="links-feature-main">
        <span className="links-feature-kicker">Email</span>
        <span className="links-feature-title">{email}</span>
        <StretchArrow />
      </a>
      <button type="button" className="links-copy" onClick={copy} aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function LinksClient({ links }: { links: Record<string, string> }) {
  const items = React.useMemo(() => toItems(links), [links]);
  const email = items.find((i) => i.kind === "email");
  const social = items
    .filter((i) => ORDER.includes(i.key))
    .sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  const other = items.filter((i) => i.kind !== "email" && !ORDER.includes(i.key));

  return (
    <div className="space-y-14">
      {/* Two ways to start a conversation, up top */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/book" className="links-feature links-feature-main ht">
          <span className="links-feature-kicker">Book a call</span>
          <span className="links-feature-title">15 or 30 minutes</span>
          <StretchArrow />
        </Link>
        {email && <EmailCard email={email.handle} />}
      </div>

      <section>
        <h2 className="section-title flex items-baseline gap-3 mb-5">
          Social
          <HandNote rotate={-4} className="text-[1.1rem]">
            where I post
          </HandNote>
        </h2>
        <ul className="links-list">
          {social.map((i) => (
            <Row key={i.key} item={i} />
          ))}
        </ul>
      </section>

      {other.length > 0 && (
        <section>
          <h2 className="section-title flex items-baseline gap-3 mb-5">
            Elsewhere
            <HandNote rotate={-4} className="text-[1.1rem]">
              everything else
            </HandNote>
          </h2>
          <ul className="links-list">
            {other.map((i) => (
              <Row key={i.key} item={i} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
