import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { FibreBackground } from "@/components/FibreBackground";
import { OceanBackground } from "@/components/OceanBackground";
import { AccountModal } from "@/components/AccountModal";
import { CertificateScreen } from "@/components/CertificateScreen";
import { CrazyDoctor } from "@/components/CrazyDoctor";
import { LevelPicker } from "@/components/LevelPicker";
import { Reveal } from "@/components/Reveal";
import { ScrollStory } from "@/components/ScrollStory";
import { SkillCard } from "@/components/SkillCard";
import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import { SupportScreen } from "@/components/SupportScreen";
import { TestScreen } from "@/components/TestScreen";
import { ParticleAgent, type ParticleAgentState } from "@/components/ui/particle-agent";
import { api, type User } from "@/lib/api";
import { SKILLS, type SkillId } from "@/lib/skills";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "skilldoctor.selectedSkills";

/** States the hero figure cycles through. "idle" lets it follow the cursor. */
const HERO_STATES: ParticleAgentState[] = ["idle", "thinking", "analyse", "review"];
const HERO_STATE_MS = 7000;

const NAV_LINK =
  "inline-flex h-10 items-center rounded-full px-3.5 text-sm text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300";

/** Read saved skill choices from this browser. Bad or old data is ignored. */
function loadSelection(): SkillId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.filter((id): id is SkillId => SKILLS.some((skill) => skill.id === id));
  } catch {
    return [];
  }
}

function formatList(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function App() {
  const [selected, setSelected] = useState<SkillId[]>(loadSelection);
  const [view, setView] = useState<"home" | "levels" | "test" | "certificate" | "support">(
    "home",
  );
  const [activeSkill, setActiveSkill] = useState<SkillId | null>(null);
  const [activeLevel, setActiveLevel] = useState(1);
  const [figureState, setFigureState] = useState<ParticleAgentState>("idle");
  const figureRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  // Ask the server who is signed in. If the API is down, the page still works.
  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  const signOut = () => {
    api
      .logout()
      .catch(() => undefined)
      .finally(() => setUser(null));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      // Storage can be full or blocked. The page still works for this visit.
    }
  }, [selected]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  // Cycle the figure through its calm states so the body animations show.
  // Under reduced motion it stays at rest.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let index = 0;
    const timer = window.setInterval(() => {
      index = (index + 1) % HERO_STATES.length;
      setFigureState(HERO_STATES[index]);
    }, HERO_STATE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const toggle = (id: SkillId) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const chosenNames = SKILLS.filter((skill) => selected.includes(skill.id)).map(
    (skill) => skill.name,
  );

  const handleStart = () => {
    const first = selected[0];
    if (!first) return;
    setActiveSkill(first);
    setView("levels");
  };

  const statusText =
    selected.length > 0
      ? `Ready: ${formatList(chosenNames)}.`
      : "Choose at least one skill to start.";

  // The particle figure sits on the right of the hero. Events over the copy
  // are passed on, so the head follows the cursor across the whole first screen.
  const particleRoot = () => figureRef.current?.firstElementChild as HTMLElement | null;

  const forwardPointer = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const el = particleRoot();
    if (!el || el.contains(event.target as Node)) return;
    el.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        clientX: event.clientX,
        clientY: event.clientY,
        pointerType: event.pointerType,
      }),
    );
  };

  const releasePointer = (event: ReactPointerEvent<HTMLElement>) => {
    const el = particleRoot();
    if (!el) return;
    if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
    el.dispatchEvent(
      new PointerEvent("pointerout", {
        bubbles: true,
        relatedTarget: null,
        pointerType: event.pointerType,
      }),
    );
  };

  if (view === "support") {
    return <SupportScreen user={user} onHome={() => setView("home")} />;
  }

  if (view === "levels" && activeSkill) {
    return (
      <LevelPicker
        initialSkill={activeSkill}
        available={selected.length > 0 ? selected : SKILLS.map((skill) => skill.id)}
        user={user}
        onPick={(skill, level) => {
          setActiveSkill(skill);
          setActiveLevel(level);
          setView("test");
        }}
        onHome={() => setView("home")}
        onCertificate={() => setView("certificate")}
      />
    );
  }

  if (view === "certificate") {
    return (
      <>
        <CertificateScreen
          user={user}
          onSignIn={() => setAccountOpen(true)}
          onHome={() => setView("home")}
          onBack={() => setView(activeSkill ? "levels" : "home")}
        />
        <AccountModal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          onAuth={setUser}
        />
      </>
    );
  }

  if (view === "test" && activeSkill) {
    return (
      <TestScreen
        key={`${activeSkill}-${activeLevel}`}
        skill={activeSkill}
        level={activeLevel}
        user={user}
        onBack={() => setView("levels")}
        onChangeLevel={setActiveLevel}
      />
    );
  }

  return (
    <div className="flex min-h-svh flex-col text-white">
      <OceanBackground />

      <main className="flex-1">
        {/* ── First screen: the hero alone. The figure covers the right half. ── */}
        <section
          id="top"
          onPointerMove={forwardPointer}
          onPointerLeave={releasePointer}
          className="relative flex h-svh min-h-[620px] flex-col overflow-hidden"
        >
          <header className="wrap relative z-20 flex items-center justify-between gap-4 py-4">
            <a
              href="#top"
              className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              {/* The mark sits a touch left and low, like a hand-stamped seal. */}
              <SkillDoctorLogo className="h-10 w-10 shrink-0 -translate-x-0.5 translate-y-[1px]" />
              <span className="font-display text-lg font-semibold tracking-tight">
                Skill Doctor
              </span>
            </a>
            <nav aria-label="Page" className="flex items-center">
              <a href="#skills" className={NAV_LINK}>
                Skills
              </a>
              <a href="#how" className={NAV_LINK}>
                How it works
              </a>
              <button
                type="button"
                onClick={() => setView("certificate")}
                className={NAV_LINK}
              >
                Certificate
              </button>
              {user ? (
                <span className="ml-1 flex items-center gap-1">
                  <span className="hidden max-w-[140px] truncate px-2 text-sm text-white/80 sm:inline">
                    {user.name}
                  </span>
                  <button type="button" onClick={signOut} className="btn-ghost h-10 px-4 text-sm">
                    Sign out
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="btn-ghost ml-1 h-10 px-4 text-sm"
                >
                  Sign in
                </button>
              )}
            </nav>
          </header>

          <div className="wrap relative z-10 shrink-0 lg:pt-[3vh]">
            <div className="max-w-[560px] lg:w-[46%]">
              <p
                className="enter text-sm leading-5 text-cyan-100/85"
                style={{ animationDelay: "40ms" }}
              >
                5 skills · 25 hands-on problems · No multiple choice
              </p>

              <h1
                className="enter mt-4 font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.03em] sm:text-6xl xl:text-[76px]"
                style={{ animationDelay: "100ms" }}
              >
                Prove what you know.
              </h1>

              <p
                className="enter mt-5 max-w-[46ch] text-[17px] leading-7 text-white/70 sm:text-lg lg:text-xl lg:leading-8"
                style={{ animationDelay: "160ms" }}
              >
                Pick your skills. Solve one real problem per level, from Level 1 (Novice) to
                Level 5 (Expert). Get a practice certificate for your resume.
              </p>

              <div
                className="enter mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3"
                style={{ animationDelay: "220ms" }}
              >
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={selected.length === 0}
                  className="btn-primary h-[52px] w-full px-6 text-[15px] sm:w-auto"
                >
                  <span
                    aria-hidden
                    className="grid h-7 w-7 place-items-center rounded-full bg-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor">
                      <path d="M5 3.2v9.6L13 8 5 3.2Z" />
                    </svg>
                  </span>
                  {selected.length > 0 ? `Start test · ${selected.length} selected` : "Start test"}
                </button>
                <a href="#skills" className="btn-ghost h-11 w-full px-5 text-[15px] sm:w-auto">
                  Choose skills
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M8 3v10M4 9l4 4 4-4" />
                  </svg>
                </a>
              </div>

              <p
                aria-live="polite"
                className="mt-3 min-h-5 text-sm leading-5 text-cyan-100/85"
              >
                {statusText}
              </p>
            </div>
          </div>

          {/* Particle figure. Phone: fills the rest of the first screen.
              Desktop: bleeds off the right and bottom edges, over half the screen. */}
          <div className="relative mt-2 min-h-[240px] w-full flex-1 lg:absolute lg:-top-[6%] lg:right-[-6%] lg:bottom-auto lg:left-auto lg:mt-0 lg:h-[136%] lg:w-[68%] lg:flex-none">
            <div
              ref={figureRef}
              className="absolute inset-x-[-42%] top-[-14%] bottom-[-40%] lg:inset-0"
            >
              <ParticleAgent state={figureState} className="h-full w-full bg-transparent!" />
            </div>
          </div>

          {/* Nearer strands pass in front of the figure, under the copy. */}
          <FibreBackground
            layer="front"
            className="pointer-events-none absolute inset-0 z-[5] block h-full w-full"
          />
        </section>

        {/* ── Screen two: skills as tiles ── */}
        <section
          id="skills"
          aria-labelledby="skills-heading"
          className="relative scroll-mt-4 py-20 sm:py-24 lg:min-h-svh lg:pt-[9vh]"
        >
          <div className="wrap">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <Reveal variant="left">
                <h2
                  id="skills-heading"
                  className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl"
                >
                  Choose your skills
                </h2>
                <p className="mt-3 max-w-[46ch] text-base leading-6 text-white/65 sm:text-lg sm:leading-7">
                  Pick one or more. Your choices stay in this browser.
                </p>
              </Reveal>
              <Reveal variant="right" delay={80}>
                <p className="max-w-[36ch] text-[13px] font-medium leading-5 text-white/55 md:text-right">
                  Levels 1–5: Novice, Learner, Intermediate, Proficient, Expert
                </p>
              </Reveal>
            </div>

            {/* Two wide tiles on row one, three on row two. Every row is full. */}
            <div className="mt-8 flex flex-wrap gap-6">
              {SKILLS.map((skill, index) => (
                <Reveal
                  key={skill.id}
                  variant={(["left", "right", "up", "zoom", "up"] as const)[index] ?? "up"}
                  delay={index * 70}
                  className={cn(
                    "w-full md:w-[calc(50%-12px)]",
                    index >= 2 && "xl:w-[calc(33.333%-16px)]",
                    index === 4 && "md:w-full xl:w-[calc(33.333%-16px)]",
                  )}
                >
                  <SkillCard
                    skill={skill}
                    selected={selected.includes(skill.id)}
                    onToggle={toggle}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Scroll story: floating views on a pinned stage ── */}
        <ScrollStory />
      </main>

      <CrazyDoctor
        context={{
          page: "home",
          lastResult: selected.length > 0 ? statusText : undefined,
        }}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onAuth={setUser}
      />

      <footer className="wrap flex flex-col gap-3 border-t border-white/10 py-6 text-[13px] leading-5 text-white/55 sm:flex-row sm:items-center sm:justify-between">
        <p>Skill Doctor · Your personal skill verification partner</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => setView("support")}
            className="rounded underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Contact support
          </button>
          <p>Assess · Learn · Grow</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
