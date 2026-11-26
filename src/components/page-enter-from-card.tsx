"use client";
import { useEffect } from "react";
import Image from "next/image";
import { consumeTransition } from "@/lib/page-transition";

interface PageEnterFromCardProps {
  src: string;
  alt: string;
  content: "projects" | "articles";
  slug: string;
}

/** Detail-page cover. It used to fly in from the clicked card; the site-wide
 *  ASCII decode now owns the entrance (the cover resolves through the dither
 *  ramp), so this only clears any stored card transition. */
export function PageEnterFromCard({ src, alt }: PageEnterFromCardProps) {
  useEffect(() => {
    consumeTransition();
  }, []);

  return (
    <div
      style={{
        width: "100%",
        aspectRatio: "16 / 9",
        position: "relative",
        borderRadius: "var(--radius-hero, 12px)",
        overflow: "hidden",
        marginBottom: "2rem",
      }}
    >
      <Image src={src} alt={alt} fill sizes="(min-width: 800px) 736px, 100vw" style={{ objectFit: "cover" }} priority />
    </div>
  );
}
