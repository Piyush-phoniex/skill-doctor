import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import { SkillIcon } from "@/components/SkillIcon";
import { cn } from "@/lib/utils";
import { SKILLS, type SkillId } from "@/lib/skills";

export interface CertificateEntryView {
  skill: SkillId;
  level: number;
  label: string;
  issuedAt: string;
}

/** What a pass at each level shows the learner can do, for the certificate text. */
const FOCUS: Record<SkillId, string[]> = {
  python: [
    "variables, conditions and loops",
    "lists, dicts and string handling",
    "classes, methods and error handling",
    "generators and clean function design",
    "decorators and advanced problem solving",
  ],
  javascript: [
    "functions, arrays and loops",
    "objects and array methods",
    "closures and state",
    "promises and async code",
    "async flows, retries and error handling",
  ],
  "html-css": [
    "semantic HTML, the box model and simple styling",
    "flexbox and accessible navigation",
    "responsive grid layouts",
    "accessible forms and labels",
    "responsive dashboard layouts",
  ],
  dsa: [
    "searching arrays",
    "hash maps and pair sums",
    "binary search and recursion",
    "graphs and grid traversal",
    "dynamic programming and optimisation",
  ],
  sql: [
    "SELECT, filters and sorting",
    "joins across tables",
    "GROUP BY and HAVING",
    "window functions and ranking",
    "common table expressions and date arithmetic",
  ],
};

const ID_MARKS: Record<SkillId, string> = {
  python: "PY",
  javascript: "JS",
  "html-css": "HC",
  dsa: "DS",
  sql: "SQL",
};

function skillOrder(id: SkillId) {
  const index = SKILLS.findIndex((skill) => skill.id === id);
  return index < 0 ? SKILLS.length : index;
}

/** The strongest pass: highest level first, then the site's skill order. */
export function topEntry(entries: CertificateEntryView[]): CertificateEntryView | undefined {
  return [...entries].sort(
    (a, b) => b.level - a.level || skillOrder(a.skill) - skillOrder(b.skill),
  )[0];
}

/** "Sep 14, 2025"-style date from an ISO string. */
export function formatIssued(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * A stable certificate ID for one account and its set of clean passes, like
 * SD-PY-20261219-4821: skill, date of the top pass, and four check digits.
 */
export function certificateIdFor(userId: string, entries: CertificateEntryView[]): string {
  const top = topEntry(entries);
  if (!top) return "SD-0000-0000";
  const date = new Date(top.issuedAt);
  const valid = !Number.isNaN(date.getTime());
  const ymd = valid
    ? `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(
        date.getUTCDate(),
      ).padStart(2, "0")}`
    : "00000000";
  const key = `${userId}|${[...entries]
    .sort((a, b) => skillOrder(a.skill) - skillOrder(b.skill))
    .map((entry) => `${entry.skill}:${entry.level}`)
    .join(",")}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const digits = String((hash >>> 0) % 10000).padStart(4, "0");
  return `SD-${ID_MARKS[top.skill] ?? "SD"}-${ymd}-${digits}`;
}

function descriptionFor(skill: SkillId, level: number) {
  const name = SKILLS.find((item) => item.id === skill)?.name ?? "the skill";
  const focus = FOCUS[skill][level - 1] ?? "the basics";
  return `Demonstrating a solid understanding of ${name}, including ${focus} and more.`;
}

const ORANGE = "#ff8a1e";

/**
 * Square certificate in the mockup design: black sheet, orange fibres, dotted
 * head, baked signature and seal, and text that comes from the learner's
 * results. Every size is in container units (cqw), based on a 1024 square, so
 * the layout stays the same at every width.
 */
export function CertificateView({
  name,
  entries,
  certificateId,
  issuedOn,
  className,
}: {
  name: string;
  entries: CertificateEntryView[];
  certificateId?: string;
  issuedOn?: string;
  className?: string;
}) {
  const top = topEntry(entries);
  if (!top) return null;

  const topName = SKILLS.find((item) => item.id === top.skill)?.name ?? top.skill;
  const id = certificateId ?? certificateIdFor(name, entries);
  const date = issuedOn ?? formatIssued(top.issuedAt);

  return (
    <article
      className={cn(
        "certificate-sheet @container relative isolate mx-auto aspect-square w-full max-w-[720px] overflow-hidden rounded-[18px] border border-orange-400/25 bg-black font-sans text-white shadow-[0_36px_90px_-36px_rgba(255,120,30,0.45)]",
        className,
      )}
    >
      <img
        src="/brand/cert-art.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute bottom-0 right-0 h-[86%] w-auto max-w-none select-none"
        style={{
          maskImage: "linear-gradient(to right, transparent 0%, #000 16%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 16%)",
        }}
      />

      <div className="relative flex h-full flex-col p-[4.3cqw]">
        <header className="flex items-start justify-between gap-[3cqw]">
          <span className="flex items-center gap-[1.6cqw]">
            <SkillDoctorLogo className="h-[5.5cqw] w-[5.5cqw]" />
            <span className="text-[2.93cqw] font-bold leading-none tracking-[-0.02em]">
              Skill Doctor
            </span>
          </span>
          <div className="flex flex-col items-end gap-[0.8cqw] pt-[0.4cqw]">
            <p className="whitespace-nowrap text-[1.86cqw] font-medium uppercase leading-none tracking-[0.22em] text-white/80">
              Skills <span style={{ color: ORANGE }}>•</span> Growth{" "}
              <span style={{ color: ORANGE }}>•</span> Opportunity
            </p>
            <p className="whitespace-nowrap text-[1.37cqw] font-medium leading-none tracking-[0.06em] text-amber-200/75">
              Practice certificate · Unverified
            </p>
          </div>
        </header>

        <div className="mt-[5.3cqw] max-w-[58cqw]">
          <h2 className="text-[7.23cqw] font-extrabold leading-[0.93] tracking-[-0.035em]">
            Certificate of
            <br />
            <span className="bg-gradient-to-r from-[#ff8a1e] via-[#ff7a1a] to-[#ff9a2e] bg-clip-text text-transparent">
              Achievement
            </span>
          </h2>

          <p className="mt-[2.7cqw] text-[2.54cqw] leading-[1.25] text-white/85">
            This is to certify that
          </p>
          <p className="mt-[0.5cqw] line-clamp-2 break-words text-[5.66cqw] font-extrabold italic leading-[1.06] tracking-[-0.02em]">
            {name}
          </p>
          <div
            aria-hidden
            className="mt-[1cqw] h-[0.3cqw] w-[49cqw] bg-gradient-to-r from-[#ff8a1e] via-[#ff8a1e]/75 to-transparent shadow-[0_0_1.4cqw_rgba(255,138,30,0.55)]"
          />

          <p className="mt-[2.5cqw] whitespace-nowrap text-[2.14cqw] leading-[1.3] text-white/85">
            has successfully completed the Skill Doctor assessment for
          </p>
          <div className="mt-[1.8cqw] flex items-center gap-[1.9cqw]">
            <SkillIcon id={top.skill} className="h-[5.4cqw] w-[5.4cqw] shrink-0" />
            <p className="text-[3.6cqw] font-bold leading-[1.1] tracking-[-0.02em]">
              {top.label} in <span style={{ color: ORANGE }}>{topName}</span>
            </p>
          </div>
          <p className="mt-[2cqw] max-w-[50cqw] text-[2.15cqw] leading-[1.35] text-white/85">
            {descriptionFor(top.skill, top.level)}
          </p>
        </div>

        <div className="mb-[11.9cqw] mt-auto flex items-stretch gap-[1.5cqw]">
          <div className="border-l-[0.24cqw] border-[#ff8a1e] pl-[1.2cqw]">
            <p className="whitespace-nowrap text-[1.55cqw] leading-[1.3] text-white/70">
              Issued On
            </p>
            <p className="mt-[0.4cqw] whitespace-nowrap text-[1.85cqw] font-medium leading-[1.3]">
              {date}
            </p>
          </div>
          <div className="border-l-[0.24cqw] border-[#ff8a1e] pl-[1.2cqw]">
            <p className="whitespace-nowrap text-[1.55cqw] leading-[1.3] text-white/70">
              Certificate ID
            </p>
            <p className="mt-[0.4cqw] whitespace-nowrap font-mono text-[1.48cqw] font-medium leading-[1.3] tracking-[-0.02em]">
              {id}
            </p>
          </div>
          <div className="border-l-[0.24cqw] border-[#ff8a1e] pl-[1.2cqw]">
            <p className="whitespace-nowrap text-[1.55cqw] leading-[1.3] text-white/70">
              Proficiency Level
            </p>
            <p
              className="mt-[0.4cqw] whitespace-nowrap text-[1.85cqw] font-bold leading-[1.3]"
              style={{ color: ORANGE }}
            >
              {top.label}
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-[4.4cqw] left-[4.3cqw] flex w-[78cqw] items-center gap-[2.2cqw]">
        <p className="whitespace-nowrap text-[1.66cqw] font-medium uppercase leading-none tracking-[0.24em] text-white/85">
          Learn <span style={{ color: ORANGE }}>•</span> Practice{" "}
          <span style={{ color: ORANGE }}>•</span> Excel
        </p>
        <div
          aria-hidden
          className="h-[0.2cqw] flex-1 bg-gradient-to-r from-[#f07a16] via-[#c9640f] to-[#7a3a08]/30"
        />
      </div>
    </article>
  );
}
