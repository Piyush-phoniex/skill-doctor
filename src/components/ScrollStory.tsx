import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CertificateCard } from "@/components/CertificateCard";
import { SkillIcon } from "@/components/SkillIcon";
import { SKILLS } from "@/lib/skills";

interface Beat {
  eyebrow: string;
  title: string;
  text: string;
  note?: string;
}

const BEATS: Beat[] = [
  {
    eyebrow: "01 · Pick your skills",
    title: "Choose what you want to prove.",
    text: "Five skills: Python, JavaScript, HTML & CSS, DSA and SQL. Pick one or more. Your choices stay in this browser.",
  },
  {
    eyebrow: "02 · Solve real problems",
    title: "One real problem per level.",
    text: "Write real code in the browser. No multiple choice. Each level gives you 10 to 50 minutes, and a checker runs your code against real tests.",
  },
  {
    eyebrow: "03 · Get a certificate",
    title: "Proof of what you can do.",
    text: "Your best passed level in each skill goes on a practice certificate. Download it and add it to your resume.",
    note: "Practice certificate (unverified). Version 1 runs only in your browser, so the certificate is for practice, not proof.",
  },
];

/** Scroll windows of the three beats, as a share of the whole story (0 to 1). */
const WINDOWS: [number, number][] = [
  [0, 0.36],
  [0.34, 0.68],
  [0.66, 1],
];

/** Where each floating skill tile sits, in percent of the visual stage. */
const TILE_LAYOUT = [
  { x: 58, y: 24, ry: 16, rz: -7 },
  { x: 76, y: 18, ry: -12, rz: 5 },
  { x: 64, y: 52, ry: 10, rz: 3 },
  { x: 82, y: 48, ry: -16, rz: -5 },
  { x: 70, y: 78, ry: 8, rz: 2 },
];

/** A wider two-column scatter on phones, so the tiles never cover each other. */
const MOBILE_TILE_LAYOUT = [
  { x: 36, y: 20, ry: 14, rz: -6 },
  { x: 74, y: 18, ry: -12, rz: 5 },
  { x: 35, y: 52, ry: 9, rz: 3 },
  { x: 75, y: 48, ry: -14, rz: -5 },
  { x: 55, y: 82, ry: 7, rz: 2 },
];

const PREVIEW_TESTS = [
  "sumEven([1, 2, 3, 4]) \u2192 6",
  "sumEven([-2, 5, 7]) \u2192 -2",
  "sumEven([]) \u2192 0",
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

const PANEL_STYLE = { "--accent": "#38bdf8", "--accent2": "#5eead4" } as CSSProperties;

/**
 * How it works, as a scroll-driven story. The stage stays pinned while the
 * page scrolls: five skill tiles float, a test screen card rises and
 * straightens, and the certificate rises out of a glow and straightens too.
 * Under reduced motion it becomes a plain, still section.
 */
export function ScrollStory() {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLElement>(null);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const beatRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const certRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (reduced) return;
    const wrap = wrapRef.current;
    if (!wrap) return;

    const apply = (p: number, time: number) => {
      const mobile = window.innerWidth < 1024;
      const mobileScale = mobile ? 0.8 : 1;

      // Beat 1: five skill tiles float, bob and slowly turn.
      const t1 = clamp01(p / WINDOWS[0][1]);
      const pres1 = 1 - smooth(0.29, 0.36, p);
      const beat1 = beatRefs.current[0];
      if (beat1) beat1.style.opacity = pres1.toFixed(3);
      const layout = mobile ? MOBILE_TILE_LAYOUT : TILE_LAYOUT;
      tileRefs.current.forEach((el, i) => {
        if (!el) return;
        const base = layout[i];
        el.style.left = `${base.x}%`;
        el.style.top = `${base.y}%`;
        const spread = lerp(0.88, 1.08, t1);
        const dx = (base.x - 70) * (spread - 1) * 2.2;
        const bob = Math.sin(time * 0.9 + i * 1.3) * 8;
        const dy = (base.y - 50) * (spread - 1) * 1.6 + bob;
        const ry = base.ry + (t1 - 0.5) * 26;
        const rx = Math.sin(time * 0.6 + i * 1.1) * 4;
        const rz = base.rz + (t1 - 0.5) * 6;
        const sc = mobileScale * lerp(0.94, 1.02, t1);
        el.style.transform =
          `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) ` +
          `rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) ` +
          `scale(${sc.toFixed(3)})`;
      });

      // Beat 2: the test screen card rises and straightens.
      const t2 = clamp01((p - WINDOWS[1][0]) / (WINDOWS[1][1] - WINDOWS[1][0]));
      const pres2 = smooth(0.34, 0.41, p) * (1 - smooth(0.61, 0.68, p));
      const beat2 = beatRefs.current[1];
      if (beat2) beat2.style.opacity = pres2.toFixed(3);
      if (cardRef.current) {
        const dy = lerp(120, 0, t2);
        const rx = lerp(34, 0, t2);
        const sc = (mobile ? 0.84 : 1) * lerp(0.92, 1, t2);
        cardRef.current.style.transform =
          `translate(-50%, -50%) translateY(${dy.toFixed(1)}px) ` +
          `rotateX(${rx.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      }

      // Beat 3: the certificate rises out of a glow and straightens.
      const t3 = clamp01((p - WINDOWS[2][0]) / (WINDOWS[2][1] - WINDOWS[2][0]));
      const pres3 = smooth(0.66, 0.74, p);
      const beat3 = beatRefs.current[2];
      if (beat3) beat3.style.opacity = pres3.toFixed(3);
      if (certRef.current) {
        const dy = lerp(60, 0, t3);
        const rx = lerp(46, 0, t3);
        certRef.current.style.transform =
          `translateX(-50%) translateY(${dy.toFixed(1)}%) ` +
          `rotateX(${rx.toFixed(1)}deg) scale(${(mobile ? 0.68 : 0.72).toFixed(3)})`;
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = (pres3 * lerp(0.25, 1, t3)).toFixed(3);
      }

      // Text moments fade and slide with their beat.
      textRefs.current.forEach((el, i) => {
        if (!el) return;
        const [start, end] = WINDOWS[i];
        const out = i === WINDOWS.length - 1 ? 1 : 1 - smooth(end - 0.06, end, p);
        const fadeIn = i === 0 ? 1 : smooth(start, start + 0.06, p);
        const pres = fadeIn * out;
        el.style.opacity = pres.toFixed(3);
        el.style.transform = `translateY(${((1 - pres) * 28).toFixed(1)}px)`;
      });

      // Step dots: the active one grows.
      const active = p < 0.35 ? 0 : p < 0.67 ? 1 : 2;
      dotRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.width = i === active ? "28px" : "10px";
        el.style.opacity = i === active ? "1" : "0.35";
      });
    };

    let raf = 0;
    let running = false;
    let last = 0;
    let smoothed = -1;
    let target = 0;

    const readTarget = () => {
      const rect = wrap.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      target = clamp01(total > 0 ? -rect.top / total : 0);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      readTarget();
      if (smoothed < 0) smoothed = target;
      smoothed += (target - smoothed) * (1 - Math.exp(-dt / 0.12));
      apply(smoothed, now / 1000);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) start();
        else stop();
      },
      { rootMargin: "10% 0px" },
    );
    observer.observe(wrap);

    readTarget();
    smoothed = target;
    apply(smoothed, 0);
    if (!document.hidden) start();

    return () => {
      stop();
      observer.disconnect();
    };
  }, [reduced]);

  if (reduced) {
    return (
      <section
        id="how"
        aria-labelledby="how-heading"
        className="relative scroll-mt-4 py-20 sm:py-24"
      >
        <div className="wrap">
          <h2
            id="how-heading"
            className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl"
          >
            How it works
          </h2>
          <p className="mt-4 max-w-[46ch] text-base leading-6 text-white/65 sm:text-lg sm:leading-7">
            Three steps from a blank editor to a practice certificate.
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {BEATS.map((beat) => (
              <div
                key={beat.eyebrow}
                className="rounded-[20px] border border-white/10 bg-white/[0.03] p-6"
              >
                <p className="text-[13px] font-medium uppercase tracking-[0.18em] text-cyan-200/85">
                  {beat.eyebrow}
                </p>
                <h3 className="mt-3 font-display text-2xl font-medium leading-8 text-white">
                  {beat.title}
                </h3>
                <p className="mt-2 text-base leading-6 text-white/65">{beat.text}</p>
              </div>
            ))}
          </div>

          <div
            style={PANEL_STYLE}
            className="lit-panel mt-6 rounded-[20px] border border-white/10 p-4 sm:p-8"
          >
            <div className="mx-auto w-full max-w-[420px]">
              <CertificateCard />
            </div>
          </div>

          <p className="mt-6 max-w-[60ch] text-sm leading-6 text-white/60">
            <span className="font-medium text-amber-100/90">
              Practice certificate (unverified).
            </span>{" "}
            Version 1 runs only in your browser. Progress and certificates are saved in this
            browser only, so the certificate is for practice, not proof.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="how"
      ref={wrapRef}
      aria-labelledby="how-heading"
      className="relative"
      style={{ height: "340svh" }}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* Stage light behind the floating views */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_55%_at_72%_50%,rgba(14,116,144,0.22),transparent_70%)]"
        />

        {/* Text moments */}
        {BEATS.map((beat, i) => (
          <div
            key={beat.eyebrow}
            className="pointer-events-none absolute inset-x-0 bottom-[10svh] z-20 px-6 sm:px-12 lg:inset-y-0 lg:right-auto lg:flex lg:w-[44%] lg:items-center lg:px-0 lg:pl-12 xl:pl-20"
          >
            <div
              ref={(el) => {
                textRefs.current[i] = el;
              }}
              className="max-w-[520px] will-change-transform"
              style={{ opacity: i === 0 ? 1 : 0 }}
            >
              <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-cyan-200/85">
                {beat.eyebrow}
              </p>
              <h2
                id={i === 0 ? "how-heading" : undefined}
                className="mt-4 font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-[40px] xl:text-[48px]"
              >
                {beat.title}
              </h2>
              <p className="mt-4 max-w-[44ch] text-base leading-6 text-white/70 sm:text-lg sm:leading-7">
                {beat.text}
              </p>
              {beat.note ? (
                <p className="mt-4 max-w-[48ch] text-sm leading-6 text-white/55">{beat.note}</p>
              ) : null}
            </div>
          </div>
        ))}

        {/* Floating views */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[6svh] z-10 h-[48svh] [perspective:1200px] lg:inset-0 lg:h-auto"
        >
          {/* Beat 1: floating skill tiles */}
          <div
            ref={(el) => {
              beatRefs.current[0] = el;
            }}
            className="absolute inset-0"
            style={{ opacity: 1 }}
          >
            {SKILLS.map((skill, i) => (
              <div
                key={skill.id}
                ref={(el) => {
                  tileRefs.current[i] = el;
                }}
                style={
                  {
                    left: `${TILE_LAYOUT[i].x}%`,
                    top: `${TILE_LAYOUT[i].y}%`,
                    transform: "translate(-50%, -50%)",
                    "--accent": skill.accent,
                    "--accent2": skill.accent2,
                  } as CSSProperties
                }
                className="absolute w-[128px] rounded-2xl border border-white/10 bg-[#0b1622]/95 p-1.5 shadow-[0_24px_60px_-24px_rgba(2,8,18,0.9)] will-change-transform sm:w-[164px]"
              >
                <div className="lit-panel flex h-[62px] items-center rounded-xl px-2.5 sm:h-[78px] sm:px-3">
                  <SkillIcon
                    id={skill.id}
                    className="h-10 w-10 drop-shadow-[0_8px_14px_rgba(4,10,20,0.45)] sm:h-12 sm:w-12"
                  />
                </div>
                <p className="px-2 pb-1.5 pt-2 font-display text-[15px] font-medium leading-5 text-white sm:text-base">
                  {skill.name}
                </p>
              </div>
            ))}
          </div>

          {/* Beat 2: the test screen card */}
          <div
            ref={(el) => {
              beatRefs.current[1] = el;
            }}
            className="absolute inset-0"
            style={{ opacity: 0 }}
          >
            <div
              ref={cardRef}
              style={{ transform: "translate(-50%, -50%)" }}
              className="frag absolute left-1/2 top-1/2 w-[min(88vw,500px)] rounded-2xl p-4 will-change-transform sm:p-5 lg:left-[68%]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[12px] font-medium leading-4 text-white/55">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f2c40f]" />
                  JavaScript · Level 1
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[12px] leading-4 text-white/70">
                  10:00
                </span>
              </div>

              <p className="mt-4 font-display text-[20px] font-medium leading-6 text-white">
                Sum of even numbers
              </p>
              <p className="mt-1 text-[13px] leading-5 text-white/60">
                Write sumEven(numbers) to add the even numbers in an array.
              </p>

              <pre className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0a121c] p-3.5 font-mono text-[13px] leading-5 text-white/85">
                <code>
                  <span className="block">
                    <span className="text-cyan-200">function</span> sumEven(numbers) {"{"}
                  </span>
                  <span className="block">{"  "}return numbers</span>
                  <span className="block">{"    "}.filter((n) =&gt; n % 2 === 0)</span>
                  <span className="block">{"    "}.reduce((a, b) =&gt; a + b, 0);</span>
                  <span className="block">{"}"}</span>
                </code>
              </pre>

              <ul className="mt-4 space-y-2">
                {PREVIEW_TESTS.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-2.5 font-mono text-[13px] leading-5 text-white/75"
                  >
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-300/15 text-emerald-200">
                      <svg
                        viewBox="0 0 12 12"
                        className="h-2.5 w-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2.5 6.5 5 9 9.5 3.5" />
                      </svg>
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Beat 3: the certificate rises out of a glow */}
          <div
            ref={(el) => {
              beatRefs.current[2] = el;
            }}
            className="absolute inset-0 [perspective:1400px]"
            style={{ opacity: 0 }}
          >
            <div
              ref={glowRef}
              className="absolute left-1/2 top-[14%] h-[420px] w-[min(94vw,560px)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.4),rgba(45,212,191,0.12)_55%,transparent_75%)] blur-2xl lg:left-[68%]"
              style={{ opacity: 0 }}
            />
            <div
              ref={certRef}
              style={{ transform: "translateX(-50%)" }}
              className="absolute left-1/2 top-[7%] w-[min(88vw,400px)] origin-top will-change-transform lg:left-[68%] lg:top-[12%]"
            >
              <CertificateCard />
            </div>
          </div>
        </div>

        {/* Step dots */}
        <div
          aria-hidden
          className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 lg:bottom-8"
        >
          {BEATS.map((beat, i) => (
            <span
              key={beat.eyebrow}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              className="h-1.5 rounded-full bg-cyan-200 transition-[width,opacity] duration-300"
              style={{ width: i === 0 ? 28 : 10, opacity: i === 0 ? 1 : 0.35 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
