import type { CSSProperties } from "react";
import { SkillIcon } from "@/components/SkillIcon";
import { cn } from "@/lib/utils";
import type { Skill, SkillId } from "@/lib/skills";

interface SkillCardProps {
  skill: Skill;
  selected: boolean;
  onToggle: (id: SkillId) => void;
}

/**
 * A skill tile: a lit panel with the skill app icon and a real code fragment
 * on it, then the name and summary below. Click or press Enter to select it.
 * It lifts 2px on hover and never tilts.
 */
export function SkillCard({ skill, selected, onToggle }: SkillCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(skill.id)}
      style={{ "--accent": skill.accent, "--accent2": skill.accent2 } as CSSProperties}
      className={cn(
        "group flex h-full w-full flex-col rounded-[20px] border p-2 text-left transition-[transform,border-color,background-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_22px_54px_-26px_rgba(255,138,42,0.45)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none",
        selected
          ? "card-pop border-orange-300/80 bg-orange-400/[0.06] shadow-[0_18px_50px_-24px_rgba(255,138,42,0.55)]"
          : "border-white/10 bg-white/[0.03] hover:border-orange-200/35 hover:bg-white/[0.05]",
      )}
    >
      {/* Lit panel: the brightest part of the tile, with the app icon and code. */}
      <span className="lit-panel sheen relative flex h-[148px] items-center gap-4 overflow-hidden rounded-[12px] p-4 sm:h-[156px] sm:p-5">
        <SkillIcon
          id={skill.id}
          className="h-16 w-16 drop-shadow-[0_10px_18px_rgba(4,10,20,0.45)] sm:h-[76px] sm:w-[76px]"
        />
        <span
          aria-hidden
          className="frag block min-w-0 flex-1 rounded-[10px] px-3 pb-2.5 pt-2"
        >
          <span className="flex items-center gap-2 text-[11px] font-medium leading-4 text-white/55">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: skill.accent }} />
            <span className="truncate">{skill.snippet.file}</span>
          </span>
          <span className="mt-1.5 block overflow-hidden font-mono text-[11.5px] leading-[18px] text-white/85 sm:text-[12px] sm:leading-5">
            {skill.snippet.lines.map((line) => (
              <span key={line} className="block truncate whitespace-pre">
                {line}
              </span>
            ))}
          </span>
        </span>
      </span>

      <span className="flex flex-1 flex-col px-3 pb-3 pt-4 sm:px-4">
        <span className="flex items-start justify-between gap-3">
          <span className="font-display text-[19px] font-medium leading-6 text-white sm:text-[20px]">
            {skill.name}
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors",
              selected
                ? "border-orange-300 bg-orange-300 text-[#1c0d02]"
                : "border-white/20 text-transparent group-hover:border-white/50",
            )}
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
            </svg>
          </span>
        </span>
        <span className="mt-2 block text-[16px] leading-6 text-white/65">{skill.summary}</span>
        <span className="mt-auto block pt-3 text-[13px] font-medium leading-5 text-white/55">
          5 levels · 10–50 min timers
        </span>
      </span>
    </button>
  );
}
