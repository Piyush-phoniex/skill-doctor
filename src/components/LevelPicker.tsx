import { useEffect, useState } from "react";
import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import { SkillIcon } from "@/components/SkillIcon";
import type { User } from "@/lib/api";
import { firstOpenLevel, isLevelOpen, loadProgress, type ProgressMap } from "@/lib/progress";
import { LEVEL_LABELS, LEVEL_MINUTES, SKILLS, type SkillId } from "@/lib/skills";
import { cn } from "@/lib/utils";

interface LevelPickerProps {
  initialSkill: SkillId;
  available: SkillId[];
  user: User | null;
  onPick: (skill: SkillId, level: number) => void;
  onHome: () => void;
  onCertificate: () => void;
}

const GHOST_BTN = "btn-ghost h-11 px-4 text-sm";

/**
 * Level picker: five flat cards per skill. Level 1 is always open. Level N+1
 * opens after a clean pass on Level N. Locked levels show why they are locked.
 */
export function LevelPicker({
  initialSkill,
  available,
  user,
  onPick,
  onHome,
  onCertificate,
}: LevelPickerProps) {
  const skillList = available.length > 0 ? available : SKILLS.map((skill) => skill.id);
  const [skill, setSkill] = useState<SkillId>(
    skillList.includes(initialSkill) ? initialSkill : (skillList[0] ?? "javascript"),
  );
  const [progress, setProgress] = useState<ProgressMap>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadProgress(Boolean(user))
      .then((map) => {
        if (!cancelled) setProgress(map);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const info = SKILLS.find((item) => item.id === skill) ?? SKILLS[0];
  const topics = info.ladder.split(" · ");
  const nextLevel = firstOpenLevel(progress, skill);
  const passed = progress[skill] ?? 0;

  return (
    <div className="min-h-svh bg-[radial-gradient(110%_70%_at_70%_0%,#180c04_0%,#080503_40%,#000_100%)] text-white">
      <header className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
        <button
          type="button"
          onClick={onHome}
          className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <SkillDoctorLogo className="h-10 w-10 shrink-0 -translate-x-0.5 translate-y-[1px]" />
          <span className="font-display text-lg font-semibold tracking-tight">Skill Doctor</span>
        </button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCertificate} className={GHOST_BTN}>
            Certificate
          </button>
          <button type="button" onClick={onHome} className={GHOST_BTN}>
            Back to home
          </button>
        </div>
      </header>

      <main className="wrap max-w-[1080px] pb-20 pt-4">
        <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
          Choose a level
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
          {info.name}
        </h1>
        <p className="mt-3 max-w-[56ch] text-base leading-7 text-white/70">
          Pass one level to open the next. Each level gives you one real problem and a set time.
          {passed >= 5 ? " You passed all five levels." : ` Your next level is Level ${nextLevel}.`}
        </p>

        {/* Skill tabs */}
        <div role="tablist" aria-label="Skill" className="mt-6 flex flex-wrap gap-2">
          {skillList.map((id) => {
            const item = SKILLS.find((entry) => entry.id === id);
            if (!item) return null;
            const active = id === skill;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSkill(id)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300",
                  active
                    ? "border-white/60 bg-white text-black"
                    : "border-white/12 text-white/70 hover:border-white/30 hover:text-white",
                )}
              >
                <SkillIcon id={id} className="h-4 w-4" />
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Five level cards */}
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {LEVEL_LABELS.map((label, index) => {
            const level = index + 1;
            const open = isLevelOpen(progress, skill, level);
            const done = passed >= level;
            const isNext = open && !done;
            return (
              <li key={label} className="flex">
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => onPick(skill, level)}
                  aria-label={`Level ${level}, ${label}, ${
                    done ? "passed" : open ? "open" : `locked. Pass Level ${level - 1} first.`
                  }`}
                  className={cn(
                    "flex w-full flex-col rounded-2xl border p-4 text-left transition-[transform,border-color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300",
                    open
                      ? "border-white/12 bg-white/[0.04] hover:-translate-y-0.5 hover:border-white/30 motion-reduce:transition-none"
                      : "cursor-not-allowed border-white/8 bg-white/[0.015] opacity-55",
                    isNext && "border-orange-300/60 bg-orange-400/[0.06]",
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/55">
                      Level {level}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "h-2 w-2 rounded-full",
                        done ? "bg-emerald-300" : open ? "bg-orange-300" : "bg-white/25",
                      )}
                    />
                  </span>
                  <span className="mt-2 font-display text-xl font-medium leading-6">{label}</span>
                  <span className="mt-1 block text-[13px] leading-5 text-white/60">
                    {topics[index] ?? ""}
                  </span>
                  <span className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] leading-4 text-white/55">
                    <svg
                      aria-hidden
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="8" cy="8.5" r="5.5" />
                      <path d="M8 5.5v3l2 1.5" />
                    </svg>
                    {LEVEL_MINUTES[index]} min
                  </span>
                  <span
                    className={cn(
                      "mt-3 w-full rounded-lg border px-2.5 py-1.5 text-center text-[12px] font-medium leading-4",
                      done
                        ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-100"
                        : open
                          ? "border-white/15 bg-white/[0.04] text-white/85"
                          : "border-white/10 text-white/50",
                    )}
                  >
                    {loading
                      ? "Checking…"
                      : done
                        ? "Passed · Practice"
                        : open
                          ? "Open · Start"
                          : `Pass Level ${level - 1} first`}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 max-w-[70ch] text-sm leading-6 text-white/55">
          {user
            ? "Your passed levels are saved to your account."
            : "Progress is saved in this browser. Sign in on the home page to save it to your account."}
        </p>
      </main>
    </div>
  );
}
