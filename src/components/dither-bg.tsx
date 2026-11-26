"use client";
import { useEffect, useRef } from "react";

/**
 * Live background: a grainy light field. Slow domain-warped noise shapes a
 * few soft pools of light (foreground tone, accent at the peaks) that drift
 * and lean toward the pointer; per-pixel grain is mixed in so the gradients
 * never band and the surface reads like film.
 *
 * Cheap by construction: one fragment shader at half resolution (a soft
 * field needs no more), capped at 30fps, paused when the tab is hidden, a
 * single still frame for reduced motion. Colours follow the theme tokens.
 */

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uFg;
uniform vec3 uAcc;
uniform float uAlpha;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x),
             mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= .5; }
  return v;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes.y;
  float t = uTime * .03;

  // two-level domain warp: big, slow, silky shapes
  vec2 q = vec2(fbm(uv * .9 + t), fbm(uv * .9 - t + 5.2));
  vec2 r = vec2(fbm(uv * 1.2 + q * 1.8 + vec2(1.7, 9.2) + t * .6),
                fbm(uv * 1.2 + q * 1.8 + vec2(8.3, 2.8) - t * .4));
  float n = fbm(uv * 1.1 + r * 1.6);

  // pools of light: only the upper part of the field glows
  float light = smoothstep(.45, .85, n);

  // the light leans toward the pointer
  vec2 m = uMouse / uRes.y;
  float md = distance(uv, m);
  light += .35 * exp(-md * md * 5.);

  // keep the reading column calm, let the edges and the top carry it
  vec2 c = frag / uRes - .5;
  float edge = smoothstep(.05, .6, length(c * vec2(1.2, 1.)));
  float top = smoothstep(-.1, .5, c.y);
  light *= mix(.35, 1., max(edge, top * .8));

  // fine animated grain, so the soft gradients never band
  float g = hash(frag + fract(uTime * 7.) * 91.7) - .5;
  float a = clamp(light + g * .22 * (light + .15), 0., 1.) * uAlpha;

  vec3 col = mix(uFg, uAcc, smoothstep(.35, .9, n + light * .4));
  gl_FragColor = vec4(col * a, a);
}
`;

function parseColor(ctx: CanvasRenderingContext2D, value: string): [number, number, number] {
  ctx.fillStyle = "#000";
  ctx.fillStyle = value.trim() || "#000";
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

export function DitherBg() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) return; // no WebGL: the page keeps its plain background

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uTime = u("uTime"), uMouse = u("uMouse");
    const uFg = u("uFg"), uAcc = u("uAcc"), uAlpha = u("uAlpha");

    // Theme colours, re-read when the theme attribute changes
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const applyTheme = () => {
      const cs = getComputedStyle(document.documentElement);
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      const acc = parseColor(probe, cs.getPropertyValue("--accent"));
      if (dark) {
        gl.uniform3fv(uFg, parseColor(probe, cs.getPropertyValue("--foreground")));
        gl.uniform3fv(uAcc, acc);
        gl.uniform1f(uAlpha, 0.24);
      } else {
        // Dark ink on a light page reads as grime, not light: tint with the
        // accent instead (a pale wash at the base, full accent at the peaks)
        const bg = parseColor(probe, cs.getPropertyValue("--background"));
        gl.uniform3fv(uFg, acc.map((c, i) => c * 0.55 + bg[i] * 0.45) as [number, number, number]);
        gl.uniform3fv(uAcc, acc);
        gl.uniform1f(uAlpha, 0.42);
      }
    };
    applyTheme();
    const mo = new MutationObserver(applyTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Half resolution: the field is soft, and the CSS upscale is free
    const SCALE = 0.5;
    let w = 0, h = 0;
    const resize = () => {
      w = Math.max(1, Math.round(window.innerWidth * SCALE));
      h = Math.max(1, Math.round(window.innerHeight * SCALE));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };
    resize();
    window.addEventListener("resize", resize);

    // Pointer, eased so the swell drifts instead of snapping
    let mx = w * 0.7, my = h * 0.3, tx = mx, ty = my;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX * SCALE;
      ty = h - e.clientY * SCALE;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = 0, last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return; // ~30fps is plenty for a drifting field
      last = now;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform2f(uMouse, mx, my);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (still) {
      gl.uniform1f(uTime, 12);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="dither-bg" aria-hidden="true" />;
}
