import { useEffect, useRef } from "react";

/*
 * 3D fibre field: thin orange light strands that fan out from a loose knot on
 * the right and sweep left across the page, plus soft drifting embers.
 *
 * Plain WebGL2, no 3D library. Points live in a real 3D space (x right, y up,
 * z toward the viewer) and are seen through a slowly drifting perspective
 * camera, so near strands are wider and brighter than far ones.
 *
 * Two layers share the same camera clock and draw from the same field:
 *   "back"  the full field, drawn behind the whole page.
 *   "front" the nearer strands of that same field, drawn over the hero figure
 *           only, so the figure sits inside one flowing field of strands.
 */

const STRANDS = 130;
const FRONT_STRANDS = 46;
const SEGMENTS = 44;
const BOKEH = 26;
const FRONT_BOKEH = 9;

const STRAND_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;
layout(location = 1) in float aS;
layout(location = 2) in float aSide;
uniform float uTime;
uniform vec2 uRes;
uniform float uAlpha;
uniform float uZShift;
uniform float uWidth;
out float vAcross;
out vec3 vColor;
out float vAlpha;

const float FOCAL = 4.6;

vec2 camOrbit() {
  return vec2(sin(uTime * 0.11) * 0.10, sin(uTime * 0.07 + 0.6) * 0.035);
}

vec3 orbit(vec3 v, vec2 a) {
  float cy = cos(a.x);
  float sy = sin(a.x);
  float cp = cos(a.y);
  float sp = sin(a.y);
  vec3 r = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(r.x, cp * r.y - sp * r.z, sp * r.y + cp * r.z);
}

vec3 pathPoint(float s, vec4 seed, float aspect) {
  // Each strand leaves one tight knot just past the right edge and sweeps
  // across the whole page to the left edge (and a little past it).
  vec3 root = vec3(
    aspect * (1.0 + (seed.x - 0.5) * 0.12),
    0.06 + (seed.z - 0.5) * 0.42,
    -1.1 + 2.2 * seed.w + uZShift
  );
  float spread = fract(seed.x * 7.31 + 0.21);
  float lenX = (root.x + aspect * 1.06) * (0.9 + 0.4 * spread);
  // Fan slope: how far up or down the strand goes as it moves left.
  float slope = (seed.y - 0.5) * 1.6 + (seed.x - 0.5) * 0.4;
  vec3 dir = normalize(vec3(-1.0, slope * 0.58, (fract(seed.z * 5.7) - 0.5) * 0.5));
  float len = lenX / max(-dir.x, 0.4);
  vec3 perp = normalize(vec3(-dir.y, dir.x, 0.0));
  vec3 p = root + dir * len * s;

  float freq = 6.0 + 5.5 * seed.z;
  float amp = 0.10 + 0.22 * seed.w;
  float grow = smoothstep(0.0, 0.35, s) * (0.3 + 0.7 * s);
  float wave = sin(s * freq + seed.y * 6.283 - uTime * (0.5 + 0.7 * seed.w));
  float curl = sin(s * freq * 1.9 + seed.x * 9.0 - uTime * 0.9);
  // Slow water-like drift that travels along the strand.
  float flow = sin(s * 2.6 - uTime * 0.3 + seed.y * 3.0 + seed.z) * 0.035 * s;
  p += perp * (wave * amp + curl * amp * 0.35 + flow) * grow;
  // Depth sway: the strand twists toward and away from the camera.
  p.z += sin(s * freq * 0.8 + seed.z * 6.0 - uTime * 0.45) * 0.35 * grow;
  p.y -= 0.10 * s * s * (0.4 + seed.x);
  return p;
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  float s = aS;
  vec2 cam = camOrbit();
  vec3 p = orbit(pathPoint(s, aSeed, aspect), cam);
  vec3 q = orbit(pathPoint(min(s + 0.012, 1.0), aSeed, aspect), cam);

  float dp = FOCAL / (FOCAL - p.z);
  float dq = FOCAL / (FOCAL - q.z);
  vec2 ndcP = vec2(p.x * dp / aspect, p.y * dp);
  vec2 ndcQ = vec2(q.x * dq / aspect, q.y * dq);
  vec2 tPix = (ndcQ - ndcP) * vec2(aspect, 1.0);
  vec2 nPix = normalize(vec2(-tPix.y, tPix.x) + vec2(0.00001));

  // Thin strand: farther ones come out finer.
  float wPx = uWidth * (1.0 + 1.0 * aSeed.w) * (0.65 + 0.5 / max(dp, 0.2));
  float halfNdc = wPx * 2.0 / max(uRes.y, 1.0);
  vec2 offset = vec2(nPix.x * halfNdc / aspect, nPix.y * halfNdc);
  gl_Position = vec4(ndcP + offset * aSide, 0.0, 1.0);
  vAcross = aSide;

  float bright = 0.35 + 0.65 * fract(aSeed.y * 5.7);
  float shimmer = 0.8 + 0.2 * sin(uTime * 1.1 + aSeed.x * 12.0 + s * 6.0);
  float rootFade = smoothstep(0.0, 0.2, s);
  float tipFade = 1.0 - smoothstep(0.62, 1.0, s);
  float depthFade = smoothstep(-2.6, 0.6, p.z) * mix(0.55, 1.0, smoothstep(0.55, 1.35, dp));
  vAlpha = bright * shimmer * rootFade * tipFade * depthFade * 0.62 * uAlpha;

  vec3 ember = vec3(0.62, 0.14, 0.02);
  vec3 orange = vec3(1.0, 0.40, 0.08);
  vec3 hot = vec3(1.0, 0.66, 0.30);
  vec3 col = mix(ember, orange, smoothstep(0.0, 0.45, s));
  col = mix(col, hot, smoothstep(0.3, 1.0, s) * 0.65);
  // Near strands glow fuller; far ones lean red.
  col = mix(col, orange, smoothstep(-1.5, 0.8, p.z) * 0.5);
  vColor = col;
}`;

const STRAND_FRAG = `#version 300 es
precision mediump float;
in float vAcross;
in vec3 vColor;
in float vAlpha;
out vec4 outColor;
void main() {
  float body = exp(-vAcross * vAcross * 2.4) * 0.65 + exp(-vAcross * vAcross * 14.0) * 0.55;
  float a = body * vAlpha;
  outColor = vec4(vColor * a, a);
}`;

const EMBER_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;
uniform float uTime;
uniform vec2 uRes;
uniform float uDpr;
uniform float uAlpha;
uniform float uZShift;
out float vAlpha;

const float FOCAL = 4.6;

vec3 orbit(vec3 v, vec2 a) {
  float cy = cos(a.x);
  float sy = sin(a.x);
  float cp = cos(a.y);
  float sp = sin(a.y);
  vec3 r = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(r.x, cp * r.y - sp * r.z, sp * r.y + cp * r.z);
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 cam = vec2(sin(uTime * 0.11) * 0.10, sin(uTime * 0.07 + 0.6) * 0.035);
  float w = aspect * 2.4 + 0.6;
  float x = fract(aSeed.x + uTime * (0.004 + 0.008 * aSeed.w)) * w - w * 0.5;
  float y = (aSeed.y - 0.5) * 2.1 + 0.05 * sin(uTime * (0.22 + 0.3 * aSeed.z) + aSeed.x * 6.283);
  float z = (aSeed.z - 0.5) * 3.6 + uZShift;
  vec3 p = orbit(vec3(x, y, z), cam);
  float dp = FOCAL / (FOCAL - p.z);
  gl_Position = vec4(p.x * dp / aspect, p.y * dp, 0.0, 1.0);
  gl_PointSize = (9.0 + aSeed.w * aSeed.w * 64.0) * dp * uDpr;
  vAlpha = (0.10 + 0.22 * aSeed.w) * smoothstep(-2.0, 0.8, p.z) * uAlpha;
}`;

const EMBER_FRAG = `#version 300 es
precision mediump float;
in float vAlpha;
out vec4 outColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = clamp(length(c) * 2.0, 0.0, 1.0);
  float a = pow(1.0 - d, 2.2) * vAlpha;
  outColor = vec4(vec3(1.0, 0.46, 0.13) * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function link(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vert);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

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

function webGL2Available() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Canvas 2D fallback for browsers without WebGL2 (for example older Safari on
 * Mac, or a Mac with hardware acceleration off). It draws the same 3D strands
 * and embers with the same math as the shaders, so the strands show on every
 * device, not only on the ones with WebGL2.
 */
function startFibre2D(canvas: HTMLCanvasElement, front: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const layerAlpha = front ? 0.7 : 1;
  const zShift = 0;
  const widthScale = front ? 0.85 : 1;
  const FOCAL = 4.6;

  // The same field is built for both layers. The front layer keeps only the
  // strands and embers that sit near the viewer, so both layers show the same
  // pieces of one scene and blend together.
  let state = 20261218;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const allStrandSeeds = Array.from({ length: STRANDS }, () => [rand(), rand(), rand(), rand()]);
  const allEmberSeeds = Array.from({ length: BOKEH }, () => [rand(), rand(), rand(), rand()]);
  const strandSeeds = front
    ? allStrandSeeds.filter((s) => s[3] > 0.65).slice(0, FRONT_STRANDS)
    : allStrandSeeds;
  const emberSeeds = front
    ? allEmberSeeds.filter((s) => s[2] > 0.75).slice(0, FRONT_BOKEH)
    : allEmberSeeds;

  const pathPoint = (s: number, seed: number[], aspect: number, time: number): V3 => {
    const rootX = aspect * (1.0 + (seed[0] - 0.5) * 0.12);
    const rootY = 0.06 + (seed[2] - 0.5) * 0.42;
    const rootZ = -1.1 + 2.2 * seed[3] + zShift;
    const spread = fract(seed[0] * 7.31 + 0.21);
    const lenX = (rootX + aspect * 1.06) * (0.9 + 0.4 * spread);
    const slope = (seed[1] - 0.5) * 1.6 + (seed[0] - 0.5) * 0.4;
    const dl = Math.hypot(1, slope * 0.58, (fract(seed[2] * 5.7) - 0.5) * 0.5) || 1;
    const dx = -1 / dl;
    const dy = (slope * 0.58) / dl;
    const dz = ((fract(seed[2] * 5.7) - 0.5) * 0.5) / dl;
    const len = lenX / Math.max(-dx, 0.4);
    const pl = Math.hypot(dx, dy) || 1;
    const px = -dy / pl;
    const py = dx / pl;
    let x = rootX + dx * len * s;
    let y = rootY + dy * len * s;
    let z = rootZ + dz * len * s;
    const freq = 6.0 + 5.5 * seed[2];
    const amp = 0.10 + 0.22 * seed[3];
    const grow = smooth(0, 0.35, s) * (0.3 + 0.7 * s);
    const wave = Math.sin(s * freq + seed[1] * 6.283 - time * (0.5 + 0.7 * seed[3]));
    const curl = Math.sin(s * freq * 1.9 + seed[0] * 9.0 - time * 0.9);
    const flow = Math.sin(s * 2.6 - time * 0.3 + seed[1] * 3.0 + seed[2]) * 0.035 * s;
    const off = (wave * amp + curl * amp * 0.35 + flow) * grow;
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
      return { x: (o[0] * dp / aspect * 0.5 + 0.5) * w, y: (0.5 - o[1] * dp * 0.5) * h, z: o[2], dp };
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
      const wPx = widthScale * (1.0 + 1.0 * seed[3]) * (0.65 + 0.5 / Math.max(mid.dp, 0.2));
      ctx.lineWidth = Math.max(1, 1.3 * wPx);
      // Same fade along the strand as the shader: soft root, bright middle,
      // soft tip, so the 2D field reads like the WebGL field.
      const shimmer = 0.8 + 0.2 * Math.sin(time * 1.1 + seed[0] * 12.0 + 4.0);
      const b = a * shimmer;
      const grad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
      grad.addColorStop(0, "rgba(158,36,5,0)");
      grad.addColorStop(0.2, `rgba(176,40,6,${b})`);
      grad.addColorStop(0.45, `rgba(255,102,20,${b})`);
      grad.addColorStop(0.62, `rgba(255,132,40,${b})`);
      grad.addColorStop(0.82, `rgba(255,150,60,${b * 0.55})`);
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
      const y = (seed[1] - 0.5) * 2.1 + 0.05 * Math.sin(time * (0.22 + 0.3 * seed[2]) + seed[0] * 6.283);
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

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let running = false;
  let lastTime = 12;
  let prevNow = 0;

  const loop = (now: number) => {
    // Step the clock by a capped delta, so a slow frame makes a small move
    // instead of a jump. The strands glide at a steady speed.
    const dt = prevNow ? Math.min(0.05, Math.max(0, (now - prevNow) / 1000)) : 0;
    prevNow = now;
    lastTime += dt;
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

  const observer = new ResizeObserver(() => {
    resize();
    if (!running) render(lastTime);
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);

  resize();
  render(lastTime);
  startLoop();

  return () => {
    stopLoop();
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/**
 * Flowing 3D orange light strands and soft embers. Drawn with WebGL2 on a
 * transparent canvas. It stays still under reduced motion, stops when the tab
 * is hidden, and falls back to the plain black backdrop without WebGL2.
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
    const front = layer === "front";
    // No WebGL2 (older Safari, Mac with hardware acceleration off): draw the
    // strands with Canvas 2D instead of leaving the page without them.
    if (!webGL2Available()) return startFibre2D(canvas, front);
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return startFibre2D(canvas, front);

    const strand = link(gl, STRAND_VERT, STRAND_FRAG);
    const ember = link(gl, EMBER_VERT, EMBER_FRAG);
    if (!strand || !ember) return;

    const layerAlpha = front ? 0.7 : 1;
    const zShift = 0;
    const widthScale = front ? 0.85 : 1;

    // Fixed seeds, so every visit draws the same field. Both layers read the
    // same field. The front layer keeps only the strands and embers that sit
    // near the viewer, so both layers show the same pieces and blend together.
    let state = 20261218;
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    const allStrandSeeds: number[][] = Array.from({ length: STRANDS }, () => [rand(), rand(), rand(), rand()]);
    const allEmberSeeds: number[][] = Array.from({ length: BOKEH }, () => [rand(), rand(), rand(), rand()]);
    const strandSeeds = front
      ? allStrandSeeds.filter((s) => s[3] > 0.65).slice(0, FRONT_STRANDS)
      : allStrandSeeds;
    const emberSeeds = front
      ? allEmberSeeds.filter((s) => s[2] > 0.75).slice(0, FRONT_BOKEH)
      : allEmberSeeds;
    const strandCount = strandSeeds.length;
    const emberCount = emberSeeds.length;
    const strandBuf = new Float32Array(strandSeeds.flat());
    const emberBufData = new Float32Array(emberSeeds.flat());

    // Two vertices per step: one on each edge of the ribbon.
    const verts = new Float32Array((SEGMENTS + 1) * 2 * 2);
    for (let i = 0; i <= SEGMENTS; i++) {
      const s = i / SEGMENTS;
      verts.set([s, -1, s, 1], i * 4);
    }

    const seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, strandBuf, gl.STATIC_DRAW);

    const vertBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertBuf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const strandVao = gl.createVertexArray();
    gl.bindVertexArray(strandVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 8, 0);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 8, 4);

    const emberBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, emberBuf);
    gl.bufferData(gl.ARRAY_BUFFER, emberBufData, gl.STATIC_DRAW);
    const emberVao = gl.createVertexArray();
    gl.bindVertexArray(emberVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, emberBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const uTimeS = gl.getUniformLocation(strand, "uTime");
    const uResS = gl.getUniformLocation(strand, "uRes");
    const uAlphaS = gl.getUniformLocation(strand, "uAlpha");
    const uZShiftS = gl.getUniformLocation(strand, "uZShift");
    const uWidthS = gl.getUniformLocation(strand, "uWidth");
    const uTimeE = gl.getUniformLocation(ember, "uTime");
    const uResE = gl.getUniformLocation(ember, "uRes");
    const uDprE = gl.getUniformLocation(ember, "uDpr");
    const uAlphaE = gl.getUniformLocation(ember, "uAlpha");
    const uZShiftE = gl.getUniformLocation(ember, "uZShift");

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
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      gl.useProgram(strand);
      gl.bindVertexArray(strandVao);
      gl.uniform1f(uTimeS, time);
      gl.uniform2f(uResS, widthCss, heightCss);
      gl.uniform1f(uAlphaS, layerAlpha);
      gl.uniform1f(uZShiftS, zShift);
      gl.uniform1f(uWidthS, widthScale);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, strandCount);

      gl.useProgram(ember);
      gl.bindVertexArray(emberVao);
      gl.uniform1f(uTimeE, time);
      gl.uniform2f(uResE, widthCss, heightCss);
      gl.uniform1f(uDprE, dpr);
      gl.uniform1f(uAlphaE, layerAlpha);
      gl.uniform1f(uZShiftE, zShift);
      gl.drawArrays(gl.POINTS, 0, emberCount);
      gl.bindVertexArray(null);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let running = false;
    // Still frame for reduced motion: the same pose on both layers.
    let lastTime = 12;
    let prevNow = 0;

    const loop = (now: number) => {
      // Shared clock, so the back and front layers stay in step. Step it by a
      // capped delta, so a slow frame makes a small move instead of a jump.
      const dt = prevNow ? Math.min(0.05, Math.max(0, (now - prevNow) / 1000)) : 0;
      prevNow = now;
      lastTime += dt;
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

    const onLost = (event: Event) => {
      event.preventDefault();
      stopLoop();
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (!running) render(lastTime);
    });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onLost);

    resize();
    render(lastTime);
    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(seedBuf);
      gl.deleteBuffer(vertBuf);
      gl.deleteBuffer(emberBuf);
      gl.deleteVertexArray(strandVao);
      gl.deleteVertexArray(emberVao);
      gl.deleteProgram(strand);
      gl.deleteProgram(ember);
    };
  }, [layer]);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
