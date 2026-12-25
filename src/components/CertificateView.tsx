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
 * 16:9 certificate in the mockup design: black sheet, orange fibres, dotted
 * head, baked signature and seal, and text that comes from the learner's
 * results. Every size is in container units (cqw), based on the sheet width,
 * so the layout stays the same at every width.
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
        "certificate-sheet @container relative isolate mx-auto aspect-video w-full max-w-[1120px] overflow-hidden rounded-[18px] border border-orange-400/25 bg-black font-sans text-white shadow-[0_36px_90px_-36px_rgba(255,120,30,0.45)]",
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

      <div className="relative flex h-full flex-col px-[4.2cqw] py-[3.2cqw]">
        <header className="flex items-start justify-between gap-[3cqw]">
          <span className="flex items-center gap-[1.4cqw]">
            <SkillDoctorLogo className="h-[4.6cqw] w-[4.6cqw]" />
            <span className="text-[2.5cqw] font-bold leading-none tracking-[-0.02em]">
              Skill Doctor
            </span>
          </span>
          <div className="flex flex-col items-end gap-[0.7cqw] pt-[0.3cqw]">
            <p className="whitespace-nowrap text-[1.65cqw] font-medium uppercase leading-none tracking-[0.22em] text-white/80">
              Skills <span style={{ color: ORANGE }}>•</span> Growth{" "}
              <span style={{ color: ORANGE }}>•</span> Opportunity
            </p>
            <p className="whitespace-nowrap text-[1.5cqw] font-semibold uppercase leading-none tracking-[0.14em] text-green-400">
              Verified
            </p>
          </div>
        </header>

        <div className="mt-[2cqw] max-w-[60cqw]">
          <h2 className="text-[4.8cqw] font-extrabold leading-[0.95] tracking-[-0.035em]">
            Certificate of
            <br />
            <span className="bg-gradient-to-r from-[#ff8a1e] via-[#ff7a1a] to-[#ff9a2e] bg-clip-text text-transparent">
              Achievement
            </span>
          </h2>

          <p className="mt-[1.3cqw] text-[1.9cqw] leading-[1.25] text-white/85">
            This is to certify that
          </p>
          <p className="mt-[0.3cqw] line-clamp-2 break-words text-[4.1cqw] font-extrabold italic leading-[1.05] tracking-[-0.02em]">
            {name}
          </p>
          <div
            aria-hidden
            className="mt-[0.7cqw] h-[0.25cqw] w-[46cqw] bg-gradient-to-r from-[#ff8a1e] via-[#ff8a1e]/75 to-transparent shadow-[0_0_1.4cqw_rgba(255,138,30,0.55)]"
          />

          <p className="mt-[1.2cqw] whitespace-nowrap text-[1.75cqw] leading-[1.3] text-white/85">
            has successfully completed the Skill Doctor assessment for
          </p>
          <div className="mt-[0.9cqw] flex items-center gap-[1.5cqw]">
            <SkillIcon id={top.skill} className="h-[4cqw] w-[4cqw] shrink-0" />
            <p className="text-[2.75cqw] font-bold leading-[1.1] tracking-[-0.02em]">
              {top.label} in <span style={{ color: ORANGE }}>{topName}</span>
            </p>
          </div>
          <p className="mt-[0.8cqw] max-w-[56cqw] text-[1.65cqw] leading-[1.35] text-white/85">
            {descriptionFor(top.skill, top.level)}
          </p>
        </div>

        <div className="mt-[1.2cqw] flex items-stretch gap-[1.4cqw]">
          <div className="border-l-[0.2cqw] border-[#ff8a1e] pl-[1cqw]">
            <p className="whitespace-nowrap text-[1.3cqw] leading-[1.3] text-white/70">
              Issued On
            </p>
            <p className="mt-[0.3cqw] whitespace-nowrap text-[1.6cqw] font-medium leading-[1.3]">
              {date}
            </p>
          </div>
          <div className="border-l-[0.2cqw] border-[#ff8a1e] pl-[1cqw]">
            <p className="whitespace-nowrap text-[1.3cqw] leading-[1.3] text-white/70">
              Certificate ID
            </p>
            <p className="mt-[0.3cqw] whitespace-nowrap font-mono text-[1.4cqw] font-medium leading-[1.3] tracking-[-0.02em]">
              {id}
            </p>
          </div>
          <div className="border-l-[0.2cqw] border-[#ff8a1e] pl-[1cqw]">
            <p className="whitespace-nowrap text-[1.3cqw] leading-[1.3] text-white/70">
              Proficiency Level
            </p>
            <p
              className="mt-[0.3cqw] whitespace-nowrap text-[1.6cqw] font-bold leading-[1.3]"
              style={{ color: ORANGE }}
            >
              {top.label}
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-[2.8cqw] left-[4.2cqw] flex w-[78cqw] items-center gap-[1.8cqw]">
        <p className="whitespace-nowrap text-[1.3cqw] font-medium uppercase leading-none tracking-[0.24em] text-white/85">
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
