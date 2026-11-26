export type Rect = { left: number; top: number; width: number; height: number };

export type PageTransition =
  | { kind: "to-list";   content: "projects" | "articles"; cards: { slug: string; rect: Rect }[] }
  | { kind: "to-detail"; content: "projects" | "articles"; slug: string; fromRect: Rect };

// Separate key for home card rects — survives the list page so BackButton can use them
const HOME_KEY  = "__pt_home__";
const TRANS_KEY = "__pt_next__";

function safeJSON<T>(raw: string | null): T | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

export function storeTransition(t: PageTransition) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TRANS_KEY, JSON.stringify(t));
}

export function consumeTransition(): PageTransition | null {
  if (typeof window === "undefined") return null;
  const v = safeJSON<PageTransition>(sessionStorage.getItem(TRANS_KEY));
  sessionStorage.removeItem(TRANS_KEY);
  return v;
}

export type HomeCards = { content: "projects" | "articles"; cards: { slug: string; rect: Rect }[] };

export function storeHomeCards(h: HomeCards) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(HOME_KEY, JSON.stringify(h));
}

export function peekHomeCards(content: "projects" | "articles"): HomeCards | null {
  if (typeof window === "undefined") return null;
  const v = safeJSON<HomeCards>(sessionStorage.getItem(HOME_KEY));
  return v?.content === content ? v : null;
}

export function clearHomeCards() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(HOME_KEY);
}

export function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}
