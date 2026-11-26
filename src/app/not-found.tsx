import Link from "next/link";
import { Container } from "@/components/container";
import { Stagger, Item } from "@/components/anim";

export default function NotFound() {
  return (
    <Container>
      <div className="pt-8 pb-24 min-h-[60vh] flex flex-col justify-center">
        <Stagger>
          <Item fromY={0}>
            <p className="font-pixel text-7xl md:text-8xl mb-6" style={{ color: "var(--accent)" }}>
              404
            </p>
          </Item>
          <Item fromY={20}>
            <h1 className="text-3xl font-semibold tracking-tighter mb-3">Page not found</h1>
          </Item>
          <Item>
            <p className="text-sm mb-8" style={{ color: "var(--fg-muted)" }}>
              This page does not exist or has moved.
            </p>
          </Item>
          <Item>
            <Link
              href="/"
              className="pressable inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-[var(--radius-sm)]"
              style={{
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--foreground)",
              }}
            >
              &larr; Back to home
            </Link>
          </Item>
        </Stagger>
      </div>
    </Container>
  );
}