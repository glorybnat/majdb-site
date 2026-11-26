/**
 * Material 3 shape-library primitives, built as real geometry (not CSS
 * border-radius approximations). Reference:
 * https://m3.material.io/styles/shape/overview-principles
 */

type Point = [number, number];

/**
 * "Cookie" / "burst" family: a smooth polar curve whose radius is
 * cosine-modulated by lobe count, r(θ) = R·(1 + amp·cos(lobes·θ)),
 * sampled and fit through a closed Catmull-Rom → cubic-Bezier spline for a
 * continuous curve (not a rounded polygon — that reads as too angular next
 * to Material's actual scalloped/starburst silhouettes).
 *
 * Low amplitude + few lobes → a gentle "cookie" (soft scalloped circle).
 * High amplitude + more lobes → a "burst"/"sunny" (pointed starburst).
 */
export function polarBumpPath(
  cx: number,
  cy: number,
  outerR: number,
  lobes: number,
  amplitude: number,
  samplesPerLobe = 8
): string {
  const n = lobes * samplesPerLobe;
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    const theta = (i / n) * 2 * Math.PI - Math.PI / 2;
    const r = (outerR * (1 + amplitude * Math.cos(lobes * theta))) / (1 + amplitude);
    pts.push([cx + r * Math.cos(theta), cy + r * Math.sin(theta)]);
  }

  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + " Z";
}

/**
 * Original rosette construction: a star polygon (alternating outer/inner
 * vertices) with every corner rounded via a quadratic Bezier. Kept
 * separate from polarBumpPath so the background watermark's shape stays
 * exactly as designed, independent of the icon-button shape tuning above.
 */
function cookieShapePath(
  cx: number,
  cy: number,
  outerR: number,
  innerRatio: number,
  lobes: number,
  rounding: number
): string {
  function polar(r: number, angle: number): Point {
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  }
  function dist(a: Point, b: Point): number {
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  }

  const innerR = outerR * innerRatio;
  const step = Math.PI / lobes;
  const count = lobes * 2;
  const vertices: Point[] = Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + i * step;
    const r = i % 2 === 0 ? outerR : innerR;
    return polar(r, angle);
  });

  let d = "";
  for (let i = 0; i < count; i++) {
    const cur = vertices[i];
    const prev = vertices[(i - 1 + count) % count];
    const next = vertices[(i + 1) % count];

    const toPrevLen = dist(cur, prev);
    const toNextLen = dist(cur, next);
    const tPrev = Math.min(rounding * toPrevLen, toPrevLen / 2);
    const tNext = Math.min(rounding * toNextLen, toNextLen / 2);

    const a: Point = [
      cur[0] + ((prev[0] - cur[0]) / toPrevLen) * tPrev,
      cur[1] + ((prev[1] - cur[1]) / toPrevLen) * tPrev,
    ];
    const b: Point = [
      cur[0] + ((next[0] - cur[0]) / toNextLen) * tNext,
      cur[1] + ((next[1] - cur[1]) / toNextLen) * tNext,
    ];

    d += i === 0 ? `M ${a[0].toFixed(2)} ${a[1].toFixed(2)}` : ` L ${a[0].toFixed(2)} ${a[1].toFixed(2)}`;
    d += ` Q ${cur[0].toFixed(2)} ${cur[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
  }
  return d + " Z";
}

/**
 * "Pill" shape: a stadium (fully-rounded-end capsule), built directly at
 * an arbitrary angle rather than authored horizontal and rotated via CSS —
 * keeps the shape's own bounding box (and hover-rotation math) exact
 * regardless of tilt. angleDeg follows screen convention (0 = pointing
 * right, positive = clockwise, since SVG y grows downward); -45 points the
 * long axis from top-right to bottom-left.
 */
export function pillPath(
  cx: number,
  cy: number,
  length: number,
  thickness: number,
  angleDeg: number
): string {
  const a = length / 2;
  const b = thickness / 2;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rot = (x: number, y: number): Point => [cx + x * cos - y * sin, cy + x * sin + y * cos];

  const p1 = rot(-a, -b);
  const p2 = rot(a, -b);
  const p3 = rot(a, b);
  const p4 = rot(-a, b);
  return (
    `M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} ` +
    `L ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} ` +
    `A ${b} ${b} 0 0 1 ${p3[0].toFixed(2)} ${p3[1].toFixed(2)} ` +
    `L ${p4[0].toFixed(2)} ${p4[1].toFixed(2)} ` +
    `A ${b} ${b} 0 0 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Z`
  );
}

/**
 * "Pixel Circle" shape: a circle rasterized onto an NxN grid, built as a
 * single stepped (orthogonal) polygon tracing the boundary of included
 * cells — a genuinely blocky/pixelated circle silhouette, not a smooth
 * curve with a filter applied.
 */
export function pixelCirclePath(cx: number, cy: number, outerR: number, cells: number): string {
  const cellSize = (outerR * 2) / cells;
  const x0 = cx - outerR;
  const y0 = cy - outerR;

  const rows: { row: number; minCol: number; maxCol: number }[] = [];
  for (let row = 0; row < cells; row++) {
    const cyRow = y0 + (row + 0.5) * cellSize;
    let minCol = -1;
    let maxCol = -1;
    for (let col = 0; col < cells; col++) {
      const cxCol = x0 + (col + 0.5) * cellSize;
      const d = Math.hypot(cxCol - cx, cyRow - cy);
      if (d <= outerR) {
        if (minCol === -1) minCol = col;
        maxCol = col;
      }
    }
    if (minCol !== -1) rows.push({ row, minCol, maxCol });
  }

  // Walk down the right boundary, then back up the left (reversed), tracing
  // a single closed orthogonal outline around the included cells.
  const rightPts: Point[] = [];
  const leftPts: Point[] = [];
  for (const r of rows) {
    const yTop = y0 + r.row * cellSize;
    const yBot = yTop + cellSize;
    const xRight = x0 + (r.maxCol + 1) * cellSize;
    const xLeft = x0 + r.minCol * cellSize;
    rightPts.push([xRight, yTop], [xRight, yBot]);
    leftPts.push([xLeft, yTop], [xLeft, yBot]);
  }
  const pts = [...rightPts, ...leftPts.reverse()];

  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  return d + " Z";
}

/** Background watermark shape (see rosette-bg.tsx): original 16-lobe cookie. */
export const ROSETTE_PATH = cookieShapePath(200, 200, 150, 0.8, 16, 0.6);

/** "Cookie 6-sided", sized for a ~44-48px icon button. */
export const COOKIE_6_PATH = polarBumpPath(24, 24, 22, 6, 0.085);

/** "Soft Burst": more, deeper points than a cookie for a starburst read. */
export const SOFT_BURST_PATH = polarBumpPath(24, 24, 22, 10, 0.30);

/** Icon-button pill, viewBox "0 0 48 48": a thick capsule on the diagonal
 *  from top-right to bottom-left. */
export const PILL_PATH = pillPath(24, 24, 36, 28, -45);

/** Portrait mask shape, viewBox "0 0 160 160": a 20-cell pixel circle. */
export const PIXEL_CIRCLE_PATH = pixelCirclePath(80, 80, 76, 20);

/** Same pixel-circle shape in objectBoundingBox units (0-1), for use as a
 *  responsive CSS clip-path mask via clipPathUnits="objectBoundingBox" —
 *  scales automatically to whatever element size it's applied to. */
export const PIXEL_CIRCLE_PATH_NORMALIZED = pixelCirclePath(0.5, 0.5, 0.475, 20);
