import { api } from "@/lib/api";
import { allTestsPassed, runChecks } from "@/lib/runChecks";
import type { Problem } from "@/lib/problems";
import type { SkillId } from "@/lib/skills";

/**
 * Asks the server for a brand-new question for this skill and level. The
 * question is shown only after its own reference solution passes every test in
 * the same browser checker that checks the learner. One retry is allowed.
 */
export async function fetchVerifiedQuestion(
  skill: SkillId,
  level: number,
  avoidTitles: string[],
): Promise<Problem> {
  const avoid = [...avoidTitles].slice(-14);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { question } = await api.generateQuestion({ skill, level, avoid });
    try {
      if (!question.solution) throw new Error("The new question has no solution to check.");
      const outcome = await runChecks(question, question.solution, question.solutionCss ?? "");
      if (allTestsPassed(outcome, question.tests.length)) return question;
      lastError = new Error("The new question did not pass its own check. Try again.");
    } catch {
      lastError = new Error("The new question did not pass its own check. Try again.");
    }
    avoid.push(question.title);
  }

  throw lastError ?? new Error("Crazy Doctor could not build a new question right now. Try again.");
}
