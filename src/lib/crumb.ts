import type { CSSProperties } from "react";

export type Crumb = "home" | "articles" | "projects";

/** Shared-element name for the breadcrumb morph: a page's headline and the
 *  back link that returns to it carry the same one (see lib/morph-nav.ts). */
export const crumbName = (c: Crumb): CSSProperties => ({ viewTransitionName: `crumb-${c}` });
