import { api } from "@/lib/api";
import { SKILLS, type SkillId } from "@/lib/skills";

const PROGRESS_KEY = "skilldoctor.progress";

/** Highest clean passed level for each skill. Missing means 0. */
export type ProgressMap = Partial<Record<SkillId, number>>;

/** Read progress from this browser. Bad or old data is ignored. */
export function loadLocalProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    const out: ProgressMap = {};
    for (const skill of SKILLS) {
      const value = (saved as Record<string, unknown>)[skill.id];
      if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5) {
        out[skill.id] = value;
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Save a clean pass in this browser. The highest level is kept. */
export function markLevelPassed(skill: SkillId, level: number) {
  const current = loadLocalProgress();
  if ((current[skill] ?? 0) >= level) return;
  current[skill] = level;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(current));
  } catch {
    // Storage can be full or blocked. The screen still works for this visit.
  }
}

/**
 * Progress for the level picker. A signed-in learner gets progress from saved
 * results on the server. A guest gets progress from this browser only.
 */
export async function loadProgress(signedIn: boolean): Promise<ProgressMap> {
  const local = loadLocalProgress();
  if (!signedIn) return local;
  try {
    const { attempts } = await api.attempts();
    const out: ProgressMap = { ...local };
    for (const attempt of attempts) {
      if (!attempt.passed || attempt.disqualified) continue;
      const level = Math.min(5, Math.max(0, attempt.level));
      if (level > (out[attempt.skill] ?? 0)) out[attempt.skill] = level;
    }
    return out;
  } catch {
    return local;
  }
}

/** Level 1 is always open. Level N opens after a clean pass on Level N-1. */
export function isLevelOpen(progress: ProgressMap, skill: SkillId, level: number): boolean {
  if (level <= 1) return true;
  return (progress[skill] ?? 0) >= level - 1;
}

/** The next level the learner can start: the first level that is not passed yet. */
export function firstOpenLevel(progress: ProgressMap, skill: SkillId): number {
  const passed = progress[skill] ?? 0;
  return Math.min(5, passed + 1);
}
