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

type Layer = "back" | "front";
type V3 = [number, number, number];

const fract = (x: number) => x - Math.floor(x);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function orbit3(x: number, y: number, z: number, ax: number, ay: number): V3 {
  const cy = Math.cos(ax);
  const sy = Math.sin(ax);
  const cp = Math.cos(ay);
  const sp = Math.sin(ay);
  const rx = cy * x + sy * z;
  const rz = -sy * x + cy * z;
  return [rx, cp * y - sp * rz, sp * y + cp * rz];
}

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
  const strandSeeds = Array.from({ length: strandCount }, () => [rand(), rand(), rand(), rand()]);
  const emberSeeds = Array.from({ length: emberCount }, () => [rand(), rand(), rand(), rand()]);

  const pathPoint = (s: number, seed: number[], aspect: number, time: number): V3 => {
    const rootX = aspect * (0.92 + (seed[0] - 0.5) * 0.5);
    const rootY = 0.06 + (seed[2] - 0.5) * 0.55;
    const rootZ = -1.1 + 2.2 * seed[3] + zShift;
    const ang = Math.PI + (seed[1] - 0.5) * 1.9 + (seed[0] - 0.5) * 0.5;
    const len = 1.5 + 2.1 * fract(seed[0] * 7.31 + 0.21);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang) * 0.62;
    const dz = (fract(seed[2] * 5.7) - 0.5) * 0.7;
    const pl = Math.hypot(dx, dy) || 1;
    const px = -dy / pl;
    const py = dx / pl;
    let x = rootX + dx * len * s;
    let y = rootY + dy * len * s;
    let z = rootZ + dz * len * s;
    const freq = 4.2 + 4.6 * seed[2];
    const amp = 0.05 + 0.13 * seed[3];
    const grow = smooth(0, 0.35, s) * (0.3 + 0.7 * s);
    const wave = Math.sin(s * freq + seed[1] * 6.283 - time * (0.5 + 0.7 * seed[3]));
    const curl = Math.sin(s * freq * 1.9 + seed[0] * 9.0 - time * 0.9);
    const off = (wave * amp + curl * amp * 0.35) * grow;
    x += px * off;
    y += py * off;
    z += Math.sin(s * freq * 0.8 + seed[2] * 6.0 - time * 0.45) * 0.35 * grow;
    y -= 0.1 * s * s * (0.4 + seed[0]);
    return [x, y, z];
  };

  let widthCss = 1;
  let heightCss = 1;
  let dpr = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    widthCss = Math.max(1, rect.width);
    heightCss = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const project = (x: number, y: number, z: number) => {
      const o = orbit3(x, y, z, camX, camY);
      const dp = FOCAL / Math.max(FOCAL - o[2], 0.05);
      return {
        x: ((o[0] * dp) / aspect * 0.5 + 0.5) * w,
        y: (0.5 - o[1] * dp * 0.5) * h,
        z: o[2],
        dp,
      };
    };

    for (const seed of strandSeeds) {
      const pts: Array<{ x: number; y: number; z: number; dp: number }> = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const p = pathPoint(i / SEGMENTS, seed, aspect, time);
        pts.push(project(p[0], p[1], p[2]));
      }
      const first = pts[0];
      const last = pts[pts.length - 1];
      const mid = pts[Math.floor(pts.length / 2)];
      const bright = 0.35 + 0.65 * fract(seed[1] * 5.7);
      const depthFade = smooth(-2.6, 0.6, mid.z) * mix(0.55, 1, smooth(0.55, 1.35, mid.dp));
      const a = bright * 0.62 * layerAlpha * depthFade;
      if (a <= 0.01) continue;
      const wPx = widthScale * (0.8 + 1.0 * seed[3]) * (0.65 + 0.5 / Math.max(mid.dp, 0.2));
      ctx.lineWidth = Math.max(1, 1.5 * wPx);
      const grad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
      grad.addColorStop(0, "rgba(158,36,5,0)");
      grad.addColorStop(0.18, `rgba(176,40,6,${a})`);
      grad.addColorStop(0.5, `rgba(255,102,20,${a})`);
      grad.addColorStop(0.8, `rgba(255,150,60,${a * 0.8})`);
      grad.addColorStop(1, "rgba(255,168,77,0)");
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }

    for (const seed of emberSeeds) {
      const span = aspect * 2.4 + 0.6;
      const x = fract(seed[0] + time * (0.004 + 0.008 * seed[3])) * span - span * 0.5;
      const y =
        (seed[1] - 0.5) * 2.1 +
        0.05 * Math.sin(time * (0.22 + 0.3 * seed[2]) + seed[0] * 6.283);
      const z = (seed[2] - 0.5) * 3.6 + zShift;
      const pr = project(x, y, z);
      const alpha = (0.10 + 0.22 * seed[3]) * smooth(-2.0, 0.8, pr.z) * layerAlpha;
      if (alpha <= 0.01) continue;
      const r = (4.5 + seed[3] * seed[3] * 32) * pr.dp;
      if (r < 0.5) continue;
      const glow = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, r);
      glow.addColorStop(0, `rgba(255,117,33,${alpha})`);
      glow.addColorStop(0.45, `rgba(255,100,25,${alpha * 0.45})`);
      glow.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };

  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let running = false;
  // Still frame for reduced motion: the same pose on both layers.
  let lastTime = 12;

  const loop = (now: number) => {
    lastTime = now / 1000;
    render(lastTime);
    raf = requestAnimationFrame(loop);
  };
  const startLoop = () => {
    if (running || reduced || document.hidden) return;
    running = true;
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

  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(onResize);
    observer.observe(canvas);
  } else {
    window.addEventListener("resize", onResize);
  }
  document.addEventListener("visibilitychange", onVisibility);

  resize();
  render(lastTime);
  startLoop();

  return () => {
    stopLoop();
    observer?.disconnect();
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/**
 * Flowing 3D orange light strands and soft embers. It stays still under
 * reduced motion and stops when the tab is hidden.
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
