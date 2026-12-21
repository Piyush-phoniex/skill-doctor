import { useEffect, useRef } from "react";

/*
 * Orange light strands that fan out from a loose knot on the right and sweep
 * left across the page, plus soft drifting embers.
 *
 * Points live in a real 3D space (x right, y up, z toward the viewer) and are
 * seen through a slowly drifting perspective camera, so near strands are wider
 * and brighter than far ones.
 *
 * Drawn with the plain 2D canvas on every device. The earlier WebGL2 drawing
 * left the strands blank on some Macs and phones (no WebGL2, or the browser
 * dropped the graphics context), so the same math now runs on the 2D canvas
 * everywhere. The look and motion stay the same.
 *
 * To keep the page smooth, the expensive parts are done once:
 *   - each strand's shape is precomputed, not rebuilt every frame,
 *   - points and colour strings are reused, so little memory is allocated,
 *   - the canvas is drawn at 30 frames per second (the motion is slow),
 *   - drawing pauses while the canvas is off screen or the tab is hidden.
 *
 * Two layers share the same camera clock:
 *   "back"  the full field, drawn behind the whole page.
 *   "front" fewer, nearer strands, drawn over the hero figure only.
 */

const STRANDS = 130;
const FRONT_STRANDS = 46;
const SEGMENTS = 44;
const BOKEH = 26;
const FRONT_BOKEH = 9;

const FOCAL = 4.6;
const FRAME_MS = 1000 / 30;

type Layer = "back" | "front";

const fract = (x: number) => x - Math.floor(x);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Strand = {
  rootX: number;
  rootY: number;
  rootZ: number;
  ux: number;
  uy: number;
  uz: number;
  px: number;
  py: number;
  freq: number;
  amp: number;
  w1: number;
  ph1: number;
  ph2: number;
  ph3: number;
  drop: number;
  bright: number;
  wBase: number;
};

type Ember = {
  x0: number;
  speed: number;
  y0: number;
  swayAmp: number;
  swaySpeed: number;
  swayPhase: number;
  z: number;
  alpha: number;
  rBase: number;
};

function startFibre2D(canvas: HTMLCanvasElement, front: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const strandCount = front ? FRONT_STRANDS : STRANDS;
  const emberCount = front ? FRONT_BOKEH : BOKEH;
  const layerAlpha = front ? 0.7 : 1;
  const zShift = front ? 0.9 : 0;
  const widthScale = front ? 0.85 : 1;

  // Fixed seeds, so every visit draws the same field. The front layer gets
  // its own set, so its strands are not copies of the ones behind.
  let state = front ? 918273645 : 20261218;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  // Shape data that never changes while the page is open.
  const strands: Strand[] = Array.from({ length: strandCount }, () => {
    const s0 = rand();
    const s1 = rand();
    const s2 = rand();
    const s3 = rand();
    const rootX = 0.92 + (s0 - 0.5) * 0.5; // scaled by aspect at draw time
    const rootY = 0.06 + (s2 - 0.5) * 0.55;
    const rootZ = -1.1 + 2.2 * s3 + zShift;
    const ang = Math.PI + (s1 - 0.5) * 1.9 + (s0 - 0.5) * 0.5;
    const len = 1.5 + 2.1 * fract(s0 * 7.31 + 0.21);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang) * 0.62;
    const dz = (fract(s2 * 5.7) - 0.5) * 0.7;
    const pl = Math.hypot(dx, dy) || 1;
    return {
      rootX,
      rootY,
      rootZ,
      ux: dx * len,
      uy: dy * len,
      uz: dz * len,
      px: -dy / pl,
      py: dx / pl,
      freq: 4.2 + 4.6 * s2,
      amp: 0.05 + 0.13 * s3,
      w1: 0.5 + 0.7 * s3,
      ph1: s1 * 6.283,
      ph2: s0 * 9.0,
      ph3: s2 * 6.0,
      drop: 0.4 + s0,
      bright: 0.35 + 0.65 * fract(s1 * 5.7),
      wBase: 0.8 + 1.0 * s3,
    };
  });

  const embers: Ember[] = Array.from({ length: emberCount }, () => {
    const s0 = rand();
    const s1 = rand();
    const s2 = rand();
    const s3 = rand();
    return {
      x0: s0,
      speed: 0.004 + 0.008 * s3,
      y0: (s1 - 0.5) * 2.1,
      swayAmp: 0.05,
      swaySpeed: 0.22 + 0.3 * s2,
      swayPhase: s0 * 6.283,
      z: (s2 - 0.5) * 3.6 + zShift,
      alpha: 0.10 + 0.22 * s3,
      rBase: 4.5 + s3 * s3 * 32,
    };
  });

  // Precomputed per-segment factors for the wave shapes.
  const S = new Float32Array(SEGMENTS + 1);
  const grew = new Float32Array(SEGMENTS + 1);
  const dropY = new Float32Array(SEGMENTS + 1);
  for (let i = 0; i <= SEGMENTS; i++) {
    const s = i / SEGMENTS;
    S[i] = s;
    grew[i] = smooth(0, 0.35, s) * (0.3 + 0.7 * s);
    dropY[i] = 0.1 * s * s;
  }

  // Reused output buffers for the projected points of one strand.
  const ptX = new Float32Array(SEGMENTS + 1);
  const ptY = new Float32Array(SEGMENTS + 1);
  const ptZ = new Float32Array(SEGMENTS + 1);
  const ptD = new Float32Array(SEGMENTS + 1);

  // Small cache of colour strings, keyed by rounded alpha. Avoids building
  // thousands of strings each second.
  const colorCache = new Map<string, string>();
  const rgba = (r: number, g: number, b: number, a: number) => {
    const q = Math.round(Math.max(0, Math.min(1, a)) * 64) / 64;
    const key = `${r},${g},${b},${q}`;
    let out = colorCache.get(key);
    if (!out) {
      out = `rgba(${r},${g},${b},${q})`;
      colorCache.set(key, out);
    }
    return out;
  };
  const C0 = rgba(158, 36, 5, 0);
  const C4 = rgba(255, 168, 77, 0);
  const E2 = rgba(255, 90, 20, 0);

  let widthCss = 1;
  let heightCss = 1;
  let dpr = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    widthCss = Math.max(1, rect.width);
    heightCss = Math.max(1, rect.height);
    // Full-resolution canvas pixels cost a lot to clear and blend on phones.
    // One pixel per CSS pixel keeps the thin lines soft and the page smooth.
    dpr = 1;
    const w = Math.round(widthCss * dpr);
    const h = Math.round(heightCss * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const render = (time: number) => {
    const w = widthCss;
    const h = heightCss;
    const aspect = w / Math.max(h, 1);
    const camX = Math.sin(time * 0.11) * 0.1;
    const camY = Math.sin(time * 0.07 + 0.6) * 0.035;
    const cy = Math.cos(camX);
    const sy = Math.sin(camX);
    const cp = Math.cos(camY);
    const sp = Math.sin(camY);
    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const invAspect = 0.5 / aspect;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const project = (x: number, y: number, z: number, out: number[]) => {
      const rx = cy * x + sy * z;
      const rz = -sy * x + cy * z;
      const ry = cp * y - sp * rz;
      const oz = sp * y + cp * rz;
      const dp = FOCAL / Math.max(FOCAL - oz, 0.05);
      out[0] = rx * dp * invAspect * halfW + halfW;
      out[1] = halfH - ry * dp * halfH;
      out[2] = oz;
      out[3] = dp;
    };
    const tmp: number[] = [0, 0, 0, 0];

    for (let si = 0; si < strands.length; si++) {
      const st = strands[si];
      const rootX = aspect * st.rootX;
      const freq = st.freq;
      const amp = st.amp;
      const t1 = -time * st.w1 + st.ph1;
      const t2 = -time * 0.9 + st.ph2;
      const t3 = -time * 0.45 + st.ph3;
      const f19 = freq * 1.9;
      const f08 = freq * 0.8;

      for (let i = 0; i <= SEGMENTS; i++) {
        const s = S[i];
        const grow = grew[i];
        const wave = Math.sin(s * freq + t1);
        const curl = Math.sin(s * f19 + t2);
        const off = (wave * amp + curl * amp * 0.35) * grow;
        const x = rootX + st.ux * s + st.px * off;
        const y = st.rootY + st.uy * s + st.py * off - dropY[i] * st.drop;
        const z = st.rootZ + st.uz * s + Math.sin(s * f08 + t3) * 0.35 * grow;
        project(x, y, z, tmp);
        ptX[i] = tmp[0];
        ptY[i] = tmp[1];
        ptZ[i] = tmp[2];
        ptD[i] = tmp[3];
      }

      const mid = SEGMENTS >> 1;
      const midZ = ptZ[mid];
      const midD = ptD[mid];
      const depthFade = smooth(-2.6, 0.6, midZ) * mix(0.55, 1, smooth(0.55, 1.35, midD));
      const a = st.bright * 0.62 * layerAlpha * depthFade;
      if (a <= 0.01) continue;
      const wPx = widthScale * st.wBase * (0.65 + 0.5 / Math.max(midD, 0.2));
      ctx.lineWidth = Math.max(1, 1.5 * wPx);
      const grad = ctx.createLinearGradient(ptX[0], ptY[0], ptX[SEGMENTS], ptY[SEGMENTS]);
      grad.addColorStop(0, C0);
      grad.addColorStop(0.18, rgba(176, 40, 6, a));
      grad.addColorStop(0.5, rgba(255, 102, 20, a));
      grad.addColorStop(0.8, rgba(255, 150, 60, a * 0.8));
      grad.addColorStop(1, C4);
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ptX[0], ptY[0]);
      for (let i = 1; i <= SEGMENTS; i++) ctx.lineTo(ptX[i], ptY[i]);
      ctx.stroke();
    }

    for (let ei = 0; ei < embers.length; ei++) {
      const e = embers[ei];
      const span = aspect * 2.4 + 0.6;
      const x = fract(e.x0 + time * e.speed) * span - span * 0.5;
      const y = e.y0 + e.swayAmp * Math.sin(time * e.swaySpeed + e.swayPhase);
      project(x, y, e.z, tmp);
      const prZ = tmp[2];
      const prD = tmp[3];
      const a = e.alpha * smooth(-2.0, 0.8, prZ) * layerAlpha;
      if (a <= 0.01) continue;
      const r = e.rBase * prD;
      if (r < 0.5) continue;
      const glow = ctx.createRadialGradient(tmp[0], tmp[1], 0, tmp[0], tmp[1], r);
      glow.addColorStop(0, rgba(255, 117, 33, a));
      glow.addColorStop(0.45, rgba(255, 100, 25, a * 0.45));
      glow.addColorStop(1, E2);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tmp[0], tmp[1], r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };

  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let running = false;
  let onScreen = true;
  // Still frame for reduced motion: the same pose on both layers.
  let lastTime = 12;
  let lastDraw = -1e9;

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - lastDraw < FRAME_MS - 1) return;
    lastDraw = now;
    lastTime = now / 1000;
    render(lastTime);
  };
  const startLoop = () => {
    if (running || reduced || document.hidden || !onScreen) return;
    running = true;
    lastDraw = -1e9;
    raf = requestAnimationFrame(loop);
  };
  const stopLoop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const onResize = () => {
    resize();
    if (!running) render(lastTime);
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", onResize);
  }

  let viewObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver === "function") {
    viewObserver = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) startLoop();
        else stopLoop();
      },
      { rootMargin: "80px" }
    );
    viewObserver.observe(canvas);
  }

  document.addEventListener("visibilitychange", onVisibility);

  resize();
  render(lastTime);
  startLoop();

  return () => {
    stopLoop();
    resizeObserver?.disconnect();
    viewObserver?.disconnect();
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/**
 * Flowing 3D orange light strands and soft embers. It stays still under
 * reduced motion and stops when it is off screen or the tab is hidden.
 */
export function FibreBackground({
  className,
  layer = "back",
}: {
  className?: string;
  layer?: Layer;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return startFibre2D(canvas, layer === "front");
  }, [layer]);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
