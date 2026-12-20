import type { SkillId } from "@/lib/skills";
import { cn } from "@/lib/utils";

interface SkillIconProps {
  id: SkillId;
  className?: string;
}

/**
 * Ink colour for each skill mark. Each mark is a single-colour hand-drawn
 * ring with a simple line glyph inside: no gradient plate, no gloss.
 */
const INK: Record<SkillId, string> = {
  python: "#8ecbff",
  javascript: "#ffd24a",
  "html-css": "#ff9a70",
  dsa: "#6fe3b4",
  sql: "#8ad4ff",
};

/** The same uneven, open ring as the hand-stamped logo, drawn small. */
const RING =
  "M33 7.5C46 7 57 17.5 57 31.5 57 45.5 46 56.5 32.5 57 19 57.5 7.5 46.5 7.5 33 7.5 19.5 17.5 8.5 32 7.2c2.5-.2 4 .1 5 .6";

/**
 * A skill drawn as a small hand-drawn ink mark: an uneven coloured ring and
 * a plain line glyph. Decorative: the skill name always sits next to it in text.
 */
export function SkillIcon({ id, className }: SkillIconProps) {
  const ink = INK[id];

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn("shrink-0", className)}>
      <g transform="rotate(-5 32 32)">
        <path
          d={RING}
          stroke={ink}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />

        {id === "python" ? (
          <g stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M41 21c-7-4-15 0-15 6 0 5 5 5 8 5s8 0 8 5c0 6-8 9-15 5" />
            <path d="M41 21c1.6.9 2.4 2 2.4 3.4" />
          </g>
        ) : null}

        {id === "javascript" ? (
          <text
            x="32"
            y="39"
            textAnchor="middle"
            fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
            fontWeight="700"
            fontSize="21"
            letterSpacing="-1"
            fill={ink}
          >
            JS
          </text>
        ) : null}

        {id === "html-css" ? (
          <g stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M25 23 15 32l10 9" />
            <path d="M39 23l10 9-10 9" />
            <path d="M35 19 29 45" />
          </g>
        ) : null}

        {id === "dsa" ? (
          <g stroke={ink} strokeWidth="2.8" strokeLinecap="round">
            <path d="M32 24v7M32 31l-10 7M32 31l10 7" />
            <circle cx="32" cy="20" r="4.6" />
            <circle cx="21" cy="43" r="4.2" />
            <circle cx="43" cy="43" r="4.2" />
          </g>
        ) : null}

        {id === "sql" ? (
          <g stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="32" cy="21" rx="13" ry="5" />
            <path d="M19 21v20c0 2.8 5.8 5 13 5s13-2.2 13-5V21" />
            <path d="M19 31c0 2.8 5.8 5 13 5s13-2.2 13-5" />
          </g>
        ) : null}
      </g>
    </svg>
  );
}
