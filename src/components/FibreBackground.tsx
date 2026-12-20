import { useEffect, useRef } from "react";

/*
 * 3D fibre field: thin orange light strands that fan out from a loose knot on
 * the right and sweep left across the page, plus soft drifting embers.
 *
 * Plain WebGL2, no 3D library. Points live in a real 3D space (x right, y up,
 * z toward the viewer) and are seen through a slowly drifting perspective
 * camera, so near strands are wider and brighter than far ones.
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
  // Each strand leaves a loose knot on the right and sweeps left.
  vec3 root = vec3(
    aspect * (0.92 + (seed.x - 0.5) * 0.5),
    0.06 + (seed.z - 0.5) * 0.55,
    -1.1 + 2.2 * seed.w + uZShift
  );
  float ang = 3.14159 + (seed.y - 0.5) * 1.9 + (seed.x - 0.5) * 0.5;
  float len = 1.5 + 2.1 * fract(seed.x * 7.31 + 0.21);
  vec3 dir = vec3(cos(ang), sin(ang) * 0.62, (fract(seed.z * 5.7) - 0.5) * 0.7);
  vec3 perp = normalize(vec3(-dir.y, dir.x, 0.0));
  vec3 p = root + dir * len * s;

  float freq = 4.2 + 4.6 * seed.z;
  float amp = 0.05 + 0.13 * seed.w;
  float grow = smoothstep(0.0, 0.35, s) * (0.3 + 0.7 * s);
  float wave = sin(s * freq + seed.y * 6.283 - uTime * (0.5 + 0.7 * seed.w));
  float curl = sin(s * freq * 1.9 + seed.x * 9.0 - uTime * 0.9);
  p += perp * (wave * amp + curl * amp * 0.35) * grow;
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
  float wPx = uWidth * (0.8 + 1.0 * aSeed.w) * (0.65 + 0.5 / max(dp, 0.2));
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
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const strand = link(gl, STRAND_VERT, STRAND_FRAG);
    const ember = link(gl, EMBER_VERT, EMBER_FRAG);
    if (!strand || !ember) return;

    const front = layer === "front";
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

    const strandSeeds = new Float32Array(strandCount * 4);
    for (let i = 0; i < strandSeeds.length; i++) strandSeeds[i] = rand();
    const emberSeeds = new Float32Array(emberCount * 4);
    for (let i = 0; i < emberSeeds.length; i++) emberSeeds[i] = rand();

    // Two vertices per step: one on each edge of the ribbon.
    const verts = new Float32Array((SEGMENTS + 1) * 2 * 2);
    for (let i = 0; i <= SEGMENTS; i++) {
      const s = i / SEGMENTS;
      verts.set([s, -1, s, 1], i * 4);
    }

    const seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, strandSeeds, gl.STATIC_DRAW);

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
    gl.bufferData(gl.ARRAY_BUFFER, emberSeeds, gl.STATIC_DRAW);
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

    const loop = (now: number) => {
      // Shared clock, so the back and front layers stay in step.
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
