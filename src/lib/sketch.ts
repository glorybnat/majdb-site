/**
 * Hand-drawn path generator. Deterministic (seeded), dependency-free.
 *
 * Shapes are sampled into a polyline, pushed along their normals by smooth
 * low-frequency noise (a pen hand wobbles slowly, not per pixel), then drawn
 * as a Catmull-Rom spline. Closed shapes start at a random point and overshoot
 * their own start, the way a quick pen loop never quite closes.
 */

export type Pt = [number, number];
export type Rand = () => number;

/** mulberry32 */
export function rng(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(s: string | number): number {
  const str = String(s);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** Smooth 1D noise: random knots every `period` units, cosine-interpolated. */
function noise1D(r: Rand, length: number, period: number) {
  const knots = Math.max(2, Math.ceil(length / period) + 2);
  const v = Array.from({ length: knots }, () => r() * 2 - 1);
  return (t: number) => {
    const x = t / period;
    const i = Math.floor(x);
    const k = x - i;
    const a = v[Math.min(i, knots - 1)];
    const b = v[Math.min(i + 1, knots - 1)];
    const m = (1 - Math.cos(k * Math.PI)) / 2;
    return a + (b - a) * m;
  };
}

/** Polyline → smooth cubic path (Catmull-Rom, tension 1/6). */
export function spline(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Sample a rounded rect's perimeter (clockwise from top-left straight). */
function roundRectSamples(x: number, y: number, w: number, h: number, r: number, step: number): Pt[] {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const pts: Pt[] = [];
  const line = (ax: number, ay: number, bx: number, by: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);
  };
  const arc = (cx: number, cy: number, a0: number) => {
    const n = Math.max(2, Math.round((r * Math.PI) / 2 / (step * 0.6)));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((Math.PI / 2) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  line(x + r, y, x + w - r, y);
  if (r) arc(x + w - r, y + r, -Math.PI / 2);
  line(x + w, y + r, x + w, y + h - r);
  if (r) arc(x + w - r, y + h - r, 0);
  line(x + w - r, y + h, x + r, y + h);
  if (r) arc(x + r, y + h - r, Math.PI / 2);
  line(x, y + h - r, x, y + r);
  if (r) arc(x + r, y + r, Math.PI);
  return pts;
}

function ellipseSamples(cx: number, cy: number, rx: number, ry: number, step: number): Pt[] {
  const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const n = Math.max(12, Math.round(per / step));
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });
}

/** Wobble a closed loop and draw it open with an overshoot past the start. */
function looseLoop(base: Pt[], r: Rand, amp: number, overshoot: number): string {
  const n = base.length;
  // perimeter + normals
  const cum: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const a = base[i - 1];
    const b = base[i % n];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[n];
  const nz = noise1D(r, total * (1 + overshoot) + 10, 70 + r() * 50);
  const start = Math.floor(r() * n);
  const extra = Math.round(n * overshoot);
  // the pen drifts a little over the stroke: a global slow offset
  const driftX = (r() - 0.5) * amp * 1.2;
  const driftY = (r() - 0.5) * amp * 1.2;
  const out: Pt[] = [];
  let run = 0;
  for (let k = 0; k <= n + extra; k++) {
    const i = (start + k) % n;
    const p = base[i];
    if (k > 0) {
      const q = base[(i - 1 + n) % n];
      run += Math.hypot(p[0] - q[0], p[1] - q[1]);
    }
    const prev = base[(i - 1 + n) % n];
    const next = base[(i + 1) % n];
    let nx = -(next[1] - prev[1]);
    let ny = next[0] - prev[0];
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const t = k / (n + extra);
    // ends pull slightly inward / outward: the start and the overshoot never align
    const endBias = (t < 0.04 ? (0.04 - t) * 25 : 0) * amp * 0.8 - (t > 0.96 ? (t - 0.96) * 25 : 0) * amp;
    const o = nz(run) * amp + endBias;
    out.push([p[0] + nx * o + driftX * t, p[1] + ny * o + driftY * t]);
  }
  return spline(out);
}

export type RectOpts = {
  radius?: number;
  /** wobble amplitude in px */
  roughness?: number;
  passes?: number;
  overshoot?: number;
  inset?: number;
};

/** One path per pass, each a loose hand-drawn loop around the box. */
export function sketchRect(w: number, h: number, seed: number, o: RectOpts = {}): string[] {
  const { radius = 12, roughness = 1.4, passes = 2, overshoot = 0.06, inset = 1 } = o;
  const r = rng(seed);
  const base = roundRectSamples(inset, inset, w - inset * 2, h - inset * 2, radius, 18);
  return Array.from({ length: passes }, (_, p) =>
    looseLoop(base, r, roughness * (p === 0 ? 1 : 1.35), overshoot + r() * 0.04)
  );
}

export function sketchEllipse(w: number, h: number, seed: number, o: RectOpts = {}): string[] {
  const { roughness = 2, passes = 2, overshoot = 0.12, inset = 3 } = o;
  const r = rng(seed);
  const base = ellipseSamples(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 10);
  return Array.from({ length: passes }, () => looseLoop(base, r, roughness, overshoot + r() * 0.08));
}

/** Wobbly open line from a to b, with an optional bow (px, perpendicular). */
export function sketchLine(a: Pt, b: Pt, seed: number, roughness = 1.2, bow = 0): string {
  const r = rng(seed);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / len;
  const uy = (b[1] - a[1]) / len;
  const nx = -uy;
  const ny = ux;
  const nz = noise1D(r, len, 60 + r() * 40);
  const n = Math.max(4, Math.round(len / 14));
  const pts: Pt[] = [];
  const lead = (r() - 0.5) * roughness * 3;
  const tail = (r() - 0.5) * roughness * 3;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const along = -lead * (1 - t) + t * (len + tail);
    const off = nz(t * len) * roughness + Math.sin(t * Math.PI) * bow;
    pts.push([a[0] + ux * along + nx * off, a[1] + uy * along + ny * off]);
  }
  return spline(pts);
}

/** A marker swoosh under text: a long stroke and a shorter return stroke. */
export function sketchUnderline(w: number, h: number, seed: number): string[] {
  const r = rng(seed);
  const y = h * 0.55;
  const first = sketchLine([2, y + (r() - 0.5) * 2], [w - 2, y - 1 - r() * 2], seed + 1, 1.1, -(1 + r() * 2));
  const second = sketchLine(
    [w * (0.88 - r() * 0.08), y + 2 + r() * 2],
    [w * (0.08 + r() * 0.1), y + 4 + r() * 2],
    seed + 2,
    1,
    1.5
  );
  return [first, second];
}

/** A hand-drawn arrow: curved shaft (quadratic through a bent midpoint) and a two-stroke head. */
/** `wobble` scales the hand jitter on the shaft (0 = one clean curve). */
export function sketchArrow(from: Pt, to: Pt, seed: number, bend = 0.3, wobble = 1): string[] {
  const r = rng(seed);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const ctrl: Pt = [from[0] + dx / 2 + nx * len * bend, from[1] + dy / 2 + ny * len * bend];
  const n = Math.max(6, Math.round(len / 10));
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * ctrl[0] + t * t * to[0];
    const y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * ctrl[1] + t * t * to[1];
    const j = (r() - 0.5) * 1.1 * wobble * Math.sin(t * Math.PI);
    pts.push([x + nx * j, y + ny * j]);
  }
  // head direction = tangent at the end
  const tx = to[0] - ctrl[0];
  const ty = to[1] - ctrl[1];
  const tl = Math.hypot(tx, ty) || 1;
  const ang = Math.atan2(ty / tl, tx / tl);
  const head = Math.min(11, len * 0.28);
  const wing = (s: number) => {
    const a = ang + Math.PI + s * (0.5 + r() * 0.15);
    return [to[0] + Math.cos(a) * head, to[1] + Math.sin(a) * head] as Pt;
  };
  const w1 = wing(1);
  const w2 = wing(-1);
  return [spline(pts), `M${f(w1[0])} ${f(w1[1])} L${f(to[0])} ${f(to[1])} L${f(w2[0])} ${f(w2[1])}`];
}
