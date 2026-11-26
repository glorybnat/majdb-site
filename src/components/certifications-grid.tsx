"use client";
import { useRef, useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { CertEntry } from "@/lib/mdx";

gsap.registerPlugin(useGSAP);

// Grid and expanded card share the same aspect ratio → scaleX === scaleY → zero distortion during FLIP
const CARD_RATIO = "4 / 3";

function prefersReduced() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ─── Overlay (portal → document.body, escapes ancestor transforms) ─── */
function CertOverlay({
  cert,
  originRect,
  onClose,
}: {
  cert: CertEntry;
  originRect: DOMRect;
  onClose: () => void;
}) {
  const backdropRef    = useRef<HTMLDivElement>(null);
  const cardRef        = useRef<HTMLDivElement>(null);
  const detailsRef     = useRef<HTMLDivElement>(null);
  const naturalRectRef = useRef<DOMRect | null>(null);
  const closingRef     = useRef(false);

  /* ── Close: FLIP back to origin ── */
  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    const backdrop = backdropRef.current;
    const card     = cardRef.current;
    const details  = detailsRef.current;
    const natural  = naturalRectRef.current;
    if (!backdrop || !card || !natural) { onClose(); return; }

    // Uniform scale (same aspect ratio → scaleX === scaleY, no stretch)
    const scale = originRect.width / natural.width;
    const dx    = (originRect.left + originRect.width  / 2) - (natural.left + natural.width  / 2);
    const dy    = (originRect.top  + originRect.height / 2) - (natural.top  + natural.height / 2);

    const tl = gsap.timeline({ onComplete: onClose });
    if (details) tl.to(details, { opacity: 0, y: "+=8", duration: 0.16, ease: "power2.in" }, 0);
    tl.to(backdrop, { opacity: 0, duration: 0.28, ease: "power2.in" }, 0.04);
    // No opacity fade on the card — it flies back fully opaque and lands exactly
    // on the hidden original. onClose then unmounts the overlay and reveals the
    // original underneath, making the swap invisible (no blink gap).
    tl.to(card, {
      x: dx, y: dy, scale,
      transformOrigin: "center center",
      duration: 0.42, ease: "power3.in",
    }, 0);
  }, [originRect, onClose]);

  /* ── ESC ── */
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [close]);

  /* ── Open: FLIP from origin → natural CSS position ── */
  useGSAP(() => {
    const backdrop = backdropRef.current;
    const card     = cardRef.current;
    const details  = detailsRef.current;
    if (!backdrop || !card) return;

    // Read where CSS naturally placed the card (before any GSAP)
    const natural = card.getBoundingClientRect();
    naturalRectRef.current = natural;

    // Uniform scale + center offset
    const scale = originRect.width / natural.width;
    const dx    = (originRect.left + originRect.width  / 2) - (natural.left + natural.width  / 2);
    const dy    = (originRect.top  + originRect.height / 2) - (natural.top  + natural.height / 2);

    gsap.set(card,     { x: dx, y: dy, scale, transformOrigin: "center center", opacity: 1 });
    gsap.set(backdrop, { opacity: 0 });
    if (details) gsap.set(details, { opacity: 0, y: 12 });

    if (prefersReduced()) {
      gsap.set([backdrop, card, details].filter(Boolean), { opacity: 1, x: 0, y: 0, scale: 1 });
      return;
    }

    const tl = gsap.timeline();
    tl.to(backdrop, { opacity: 1, duration: 0.36, ease: "power2.out" }, 0);
    tl.to(card,     { x: 0, y: 0, scale: 1, duration: 0.54, ease: "power3.inOut" }, 0);
    if (details) tl.to(details, { opacity: 1, y: 0, duration: 0.42, ease: "power3.out" }, 0.42);
  }, []);

  return createPortal(
    <>
      {/* Full-page backdrop */}
      <div
        ref={backdropRef}
        onClick={close}
        style={{
          position: "fixed", inset: 0, zIndex: 9998,
          backdropFilter: "blur(14px) brightness(0.48)",
          WebkitBackdropFilter: "blur(14px) brightness(0.48)",
          background: "rgba(0,0,0,0.25)",
        }}
      />

      {/* Centering shell — CSS centers, GSAP handles only the FLIP delta */}
      <div
        onClick={close}
        style={{
          position: "fixed", inset: 0, zIndex: 9999,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "flex-start",
          overflowY: "auto", overflowX: "hidden",
          padding: "24px 24px 40px",
          boxSizing: "border-box",
          gap: 20, pointerEvents: "auto",
        }}
      >
        {/* Spacer so card appears vertically centred on tall screens */}
        <div style={{ flex: "1 0 0", minHeight: 8, pointerEvents: "none" }} />
        {/* Card — same 4:3 ratio as grid cell → FLIP is always uniform scale */}
        <div
          ref={cardRef}
          onClick={close}
          style={{
            width: "min(560px, 100%)",
            aspectRatio: CARD_RATIO,
            position: "relative",
            borderRadius: "var(--radius)",
            overflow: "hidden",
            pointerEvents: "auto",
            cursor: "zoom-out",
            flexShrink: 0,
            background: "var(--surface, #111)",
            boxShadow: "0 28px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.07)",
          }}
        >
          {cert.frontmatter.image ? (
            <Image
              src={cert.frontmatter.image}
              alt={cert.frontmatter.title}
              fill
              sizes="(max-width: 608px) 100vw, 560px"
              // contain → shows full certificate, no cropping, letterboxes if needed
              style={{ objectFit: "cover" }}
            />
          ) : (
            <div style={{
              width: "100%", height: "100%",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "rgba(255,255,255,0.2)", fontSize: 13,
            }}>
              {cert.frontmatter.issuer}
            </div>
          )}
        </div>

        {/* Details — slides up after card settles */}
        <div
          ref={detailsRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "min(560px, 100%)",
            display: "flex", flexDirection: "column", gap: 12,
            pointerEvents: "auto",
          }}
        >
          <div>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 700, letterSpacing: "-0.02em", color: "#f0f0f0", margin: 0 }}>
              {cert.frontmatter.title}
            </h3>
            <p style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
              {cert.frontmatter.issuer}
              {" · "}{cert.frontmatter.issueDate}
              {cert.frontmatter.expirationDate && ` – ${cert.frontmatter.expirationDate}`}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px" }}>
            {cert.frontmatter.credentialId && (
              <div>
                <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.5)", marginBottom: 2 }}>Credential ID</div>
                <div style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.55)" }}>{cert.frontmatter.credentialId}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.5)", marginBottom: 2 }}>Expires</div>
              <div style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.55)" }}>
                {cert.frontmatter.expirationDate ?? "No expiry"}
              </div>
            </div>
          </div>

          {cert.frontmatter.skills && cert.frontmatter.skills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {cert.frontmatter.skills.map((skill) => (
                <span key={skill} style={{
                  fontSize: "0.68rem", padding: "2px 9px", borderRadius: 20,
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "rgba(255,255,255,0.4)",
                  background: "rgba(255,255,255,0.04)",
                }}>
                  {skill}
                </span>
              ))}
            </div>
          )}

          {cert.frontmatter.verifyUrl && (
            <a
              href={cert.frontmatter.verifyUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "0.73rem", color: "var(--accent)",
                textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4,
              }}
            >
              ↗ Verify credential
            </a>
          )}
        </div>
        {/* Bottom spacer — mirrors top flex:1 so card stays centred on tall screens */}
        <div style={{ flex: "1 0 0", minHeight: 8, pointerEvents: "none" }} />
      </div>
    </>,
    document.body
  );
}

/* ─── Grid ─── */
export function CertificationsGrid({ certs }: { certs: CertEntry[] }) {
  const [open, setOpen] = useState<{ slug: string; rect: DOMRect } | null>(null);
  const activeCert = certs.find((c) => c.slug === open?.slug) ?? null;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {certs.map((cert, i) => (
          <CertCard
            key={cert.slug}
            cert={cert}
            isOpen={open?.slug === cert.slug}
            onOpen={(slug, rect) => setOpen({ slug, rect })}
            hiddenOnMobile={i >= 2}
          />
        ))}
      </div>

      {open && activeCert && (
        <CertOverlay
          cert={activeCert}
          originRect={open.rect}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

function CertCard({
  cert,
  isOpen,
  onOpen,
  hiddenOnMobile = false,
}: {
  cert: CertEntry;
  isOpen: boolean;
  onOpen: (slug: string, rect: DOMRect) => void;
  hiddenOnMobile?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      className={`ht cert-card ${hiddenOnMobile ? "hidden sm:block" : ""}`}
      onClick={() => !isOpen && ref.current && onOpen(cert.slug, ref.current.getBoundingClientRect())}
      style={{
        borderRadius: "var(--radius)",
        overflow: "hidden",
        cursor: isOpen ? "default" : "pointer",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        aspectRatio: CARD_RATIO,
        position: "relative",
        transition: "transform 0.2s, border-color 0.2s",
        // Hide original so the flying overlay copy appears to BE the card
        opacity: isOpen ? 0 : 1,
      }}
      onMouseEnter={(e) => {
        if (isOpen) return;
        (e.currentTarget as HTMLDivElement).style.transform = "scale(1.025)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-strong)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "scale(1)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
      }}
    >
      {cert.frontmatter.image ? (
        <Image
          src={cert.frontmatter.image}
          alt={cert.frontmatter.title}
          fill
          sizes="(min-width: 640px) 33vw, 50vw"
          style={{ objectFit: "cover" }}
        />
      ) : (
        <div style={{
          width: "100%", height: "100%",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", letterSpacing: "0.05em",
        }}>
          {cert.frontmatter.issuer}
        </div>
      )}
    </div>
  );
}
