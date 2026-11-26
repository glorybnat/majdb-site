/**
 * Extracts headings from raw MDX/Markdown source and produces
 * the same IDs that rehype-slug + github-slugger would generate.
 */

export interface TocItem {
  id: string;
  text: string;
  depth: number; // 1 = h1, 2 = h2, 3 = h3
}

/**
 * Replicate github-slugger's algorithm exactly (used internally by rehype-slug)
 * so that generated IDs always match the rendered anchor targets.
 *
 * Algorithm (from github-slugger source):
 *   1. Lowercase
 *   2. Remove characters that are not alphanumeric, space, or hyphen
 *   3. Replace spaces with hyphens
 * NOTE: Multiple consecutive hyphens are NOT collapsed — this is intentional
 * so that e.g. "Day 29 - Title" → "day-29---title" (space-hyphen-space → ---)
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    // Keep letters, digits, spaces, and hyphens; strip everything else
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .replace(/ /g, "-");
}

/** Strip inline MDX/markdown formatting from heading text. */
function stripFormatting(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")  // bold
    .replace(/\*(.+?)\*/g, "$1")      // italic
    .replace(/`(.+?)`/g, "$1")        // inline code
    .replace(/\[(.+?)\]\(.+?\)/g, "$1") // links
    .replace(/~~(.+?)~~/g, "$1")      // strikethrough
    .trim();
}

export function extractToc(source: string): TocItem[] {
  const items: TocItem[] = [];
  const seen = new Map<string, number>();

  for (const line of source.split("\n")) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (!match) continue;

    const depth = match[1].length;
    const raw   = stripFormatting(match[2]);
    let   id    = slugify(raw);

    // Handle duplicate IDs the same way github-slugger does
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;

    items.push({ id, text: raw, depth });
  }

  return items;
}
