import type { StackItem } from "@/config/stack";
import { HandNote } from "@/components/sketch";

/** Icon, or a handwritten monogram inside a pen circle when there is none. */
function Glyph({ item, size = 22 }: { item: StackItem; size?: number }) {
  if (item.icon) {
    const Icon = item.icon;
    return <Icon aria-hidden="true" style={{ width: size, height: size }} />;
  }
  if (item.img) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.img} alt="" aria-hidden="true" draggable={false} className="stack-logo" style={{ width: size + 4, height: size + 4 }} />
    );
  }
  const mono = item.mono ?? item.name.slice(0, 2);
  return (
    <span
      aria-hidden="true"
      className="stack-mono relative inline-flex items-center justify-center leading-none"
      style={{ width: size + 8, height: size + 8, fontSize: size * 0.78 }}
    >
      {mono}
    </span>
  );
}

function Wrapper({ item, className, children }: { item: StackItem; className: string; children: React.ReactNode }) {
  return item.href ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <div className={className}>{children}</div>
  );
}

/** /uses tile: pen-bordered card, icon, name and a one-line note. */
export function StackTile({ item, index }: { item: StackItem; index: number }) {
  return (
    <li className="stack-tile" style={{ "--tilt": `${index % 2 ? 0.6 : -0.6}deg` } as React.CSSProperties}>
      <Wrapper item={item} className="group card ht relative flex h-full items-start gap-3.5 p-4">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center transition-[color,transform] duration-300 group-hover:-rotate-6 group-hover:text-[color:var(--accent)]" style={{ color: "var(--foreground)" }}>
          <Glyph item={item} />
        </span>
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="font-medium">{item.name}</span>
            {item.mine && (
              <HandNote rotate={-6} className="text-[1.05rem]" style={{ color: "var(--accent)" }}>
                built by me
              </HandNote>
            )}
          </span>
          <span className="mt-0.5 block text-sm leading-snug" style={{ color: "var(--fg-muted)" }}>
            {item.note}
          </span>
        </span>
      </Wrapper>
    </li>
  );
}

/** Home preview chip: icon + name with a pen pill that draws on hover. */
export function StackChip({ item }: { item: StackItem }) {
  return (
    <li>
      <Wrapper
        item={item}
        className="stack-chip inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-[color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:text-[color:var(--accent)]"
      >
        <span className="inline-flex h-5 items-center">
          <Glyph item={item} size={15} />
        </span>
        {item.name}
      </Wrapper>
    </li>
  );
}
