import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CrazyDoctor } from "@/components/CrazyDoctor";
import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import { fetchVerifiedQuestion } from "@/lib/aiQuestion";
import { api, type DoctorContext, type User } from "@/lib/api";
import { getProblem, PROBLEMS, type CheckOutcome, type Problem } from "@/lib/problems";
import { markLevelPassed } from "@/lib/progress";
import { allTestsPassed, runChecks } from "@/lib/runChecks";
import { LEVEL_LABELS, LEVEL_MINUTES, SKILLS, type SkillId } from "@/lib/skills";
import { cn } from "@/lib/utils";

interface TestScreenProps {
  skill: SkillId;
  level: number;
  user: User | null;
  /** Back to the level picker. */
  onBack: () => void;
  /** Open another level of the same skill. */
  onChangeLevel: (level: number) => void;
}

const FORFEIT_KEY = "skilldoctor.forfeited";

function show(value: unknown) {
  try {
    const text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch {
    return String(value);
  }
}

/** Seconds as mm:ss. */
function formatTime(total: number) {
  const safe = Math.max(0, Math.round(total));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Problem ids whose solution the visitor opened in this browser. */
function loadForfeited(): Set<string> {
  try {
    const raw = localStorage.getItem(FORFEIT_KEY);
    if (!raw) return new Set();
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return new Set();
    return new Set(saved.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function markForfeited(problemId: string) {
  try {
    const next = loadForfeited();
    next.add(problemId);
    localStorage.setItem(FORFEIT_KEY, JSON.stringify([...next].slice(-200)));
  } catch {
    // Storage can be blocked. The screen still works for this visit.
  }
}

function elapsed(deadline: number, total: number) {
  const left = (deadline - Date.now()) / 1000;
  return Math.max(0, Math.min(total, Math.round(total - left)));
}

const PAGE_BG =
  "min-h-svh bg-[radial-gradient(110%_70%_at_70%_0%,#180c04_0%,#080503_40%,#000_100%)] text-white";

const PRIMARY_BTN = "btn-primary h-12 px-5 text-sm disabled:opacity-70";

const GHOST_BTN = "btn-ghost h-11 px-4 text-sm";

const GHOST_SM = "btn-ghost h-10 px-4 text-sm disabled:cursor-wait disabled:opacity-60";

const EDITOR_CLASS =
  "mt-3 block w-full resize-y rounded-xl border border-white/10 bg-[#0a0c10] p-4 font-mono text-[14px] leading-6 text-white/90 outline-none transition focus:border-orange-300/60 focus:ring-2 focus:ring-orange-300/20";

const HINTS: Record<Problem["kind"], string> = {
  js: "Press Tab to add two spaces. Your code runs in this browser only.",
  python:
    "Press Tab to add four spaces. The first run loads Python in this browser, so it can take a few seconds.",
  sql: "Your SQL runs on a small database in this browser only. Write one query.",
  htmlcss: "Press Tab to add two spaces. Your page renders in a separate sandboxed frame.",
};

function CodeBlock({ label, code, accent }: { label: string; code: string; accent: string }) {
  return (
    <div className="frag overflow-hidden rounded-2xl">
      <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5 text-[13px] font-medium leading-5 text-white/65">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
        {label}
      </div>
      <pre className="max-h-[520px] overflow-auto p-4 font-mono text-[13.5px] leading-6 text-white/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * The test screen: one hands-on problem at a chosen level, an editor and a
 * checker. Each question has a wall-clock timer. At 0:00 the Run button locks;
 * the learner can get a new question with a fresh timer or change level.
 * Opening the solution ends the test on that question: it then gives no rank
 * and no certificate, and the server enforces the same rule.
 */
export function TestScreen({ skill, level, user, onBack, onChangeLevel }: TestScreenProps) {
  const skillInfo = SKILLS.find((item) => item.id === skill);
  const skillName = skillInfo?.name ?? "This skill";
  const initialProblem = getProblem(skill, level);
  const totalSeconds = (LEVEL_MINUTES[level - 1] ?? 10) * 60;

  const [problem, setProblem] = useState<Problem | undefined>(initialProblem);
  const [code, setCode] = useState(initialProblem?.starter ?? "");
  const [css, setCss] = useState(initialProblem?.starterCss ?? "");
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "failed" | "disqualified">("idle");
  const [forfeited, setForfeited] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [newQuestion, setNewQuestion] = useState<"idle" | "loading">("idle");
  const [newError, setNewError] = useState("");
  const [askSignal, setAskSignal] = useState(0);
  const startedAt = useRef(Date.now());

  // Timer: a wall clock deadline. It does not pause when the tab is hidden.
  const deadlineRef = useRef(Date.now() + totalSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [timerDone, setTimerDone] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const timeoutSavedRef = useRef(false);
  const outcomeRef = useRef<CheckOutcome | null>(null);

  useEffect(() => {
    outcomeRef.current = outcome;
  }, [outcome]);

  useEffect(() => {
    if (timerDone || timeUp || !problem) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) setTimeUp(true);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [timerDone, timeUp, problem]);

  // At 0:00 the question is over. An unfinished or failed run saves as not passed.
  useEffect(() => {
    if (!timeUp || timeoutSavedRef.current || !problem) return;
    timeoutSavedRef.current = true;
    setTimerDone(true);
    if (!user) return;
    const results = outcomeRef.current?.ok ? outcomeRef.current.results : [];
    const passedCount = results.filter((item) => item.pass).length;
    api
      .saveAttempt({
        skill,
        level: problem.level,
        passed: false,
        passedCount,
        total: results.length || problem.tests.length,
        seconds: totalSeconds,
        code,
        css,
        problemId: problem.id,
        solutionViewed: forfeited,
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  // Load the saved forfeit state for this problem, from this browser and the account.
  useEffect(() => {
    if (!problem) return;
    const local = loadForfeited();
    setForfeited(local.has(problem.id));
    if (local.has(problem.id)) return;
    if (!user) return;
    let cancelled = false;
    api
      .isSolutionViewed(problem.id)
      .then((data) => {
        if (cancelled || !data.viewed) return;
        setForfeited(true);
        markForfeited(problem.id);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [problem, user]);

  if (!problem) {
    return (
      <div className={PAGE_BG}>
        <header className="wrap flex items-center justify-between gap-4 py-4">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <SkillDoctorLogo className="h-10 w-10 shrink-0 -translate-x-0.5 translate-y-[1px]" />
            <span className="font-display text-lg font-semibold tracking-tight">Skill Doctor</span>
          </button>
          <button type="button" onClick={onBack} className={GHOST_BTN}>
            Levels
          </button>
        </header>

        <main className="wrap flex min-h-[70svh] items-center py-10">
          <div className="max-w-[580px]">
            <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
              {skillName} · Level {level}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
              This level is not ready yet.
            </h1>
            <p className="mt-4 text-lg leading-7 text-white/70">
              Pick another level for {skillName}.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={onBack} className={PRIMARY_BTN}>
                Back to levels
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const levelLabel = LEVEL_LABELS[problem.level - 1] ?? "";
  const accent = skillInfo?.accent ?? "#f2c40f";
  const isHtml = problem.kind === "htmlcss";
  const isAiQuestion = problem.id.startsWith("ai-");
  const hasSolution = Boolean(problem.solution);

  const passedCount = outcome?.ok ? outcome.results.filter((item) => item.pass).length : 0;
  const total = outcome?.ok ? outcome.results.length : 0;
  const passed = outcome?.ok === true && total > 0 && passedCount === total;
  const cleanPass = passed && !forfeited && saveState !== "disqualified";

  const resultSummary = (() => {
    if (!outcome) return undefined;
    if (!outcome.ok) return outcome.error ?? "The checker could not run this code.";
    const failed = outcome.results
      .filter((item) => !item.pass)
      .map(
        (item) =>
          `${item.name}: ${
            item.error ? item.error : `expected ${show(item.expected)}, got ${show(item.got)}`
          }`,
      );
    return `${passedCount} of ${total} tests passed.${failed.length ? " Failed: " + failed.join(" | ") : ""}`;
  })();

  const doctorContext: DoctorContext =
    showSolution && hasSolution
      ? {
          page: "solution",
          skill,
          skillName,
          level: problem.level,
          levelLabel,
          title: problem.title,
          statement: problem.statement,
          requirements: problem.requirements,
          solutionShown: true,
          lastResult: resultSummary,
        }
      : {
          page: "test",
          skill,
          skillName,
          level: problem.level,
          levelLabel,
          title: problem.title,
          statement: problem.statement,
          requirements: problem.requirements,
          examples: problem.examples,
          fileName: problem.fileName,
          code,
          css,
          lastResult: resultSummary,
          solutionShown: forfeited,
        };

  const run = async () => {
    if (running || timeUp) return;
    setRunning(true);
    setOutcome(null);
    try {
      const result = await runChecks(problem, code, css);
      setOutcome(result);
      const allOk = allTestsPassed(result, problem.tests.length);
      if (allOk && !forfeited) {
        // A clean pass ends the timer, unlocks the next level and keeps the
        // level open for practice.
        markLevelPassed(skill, problem.level);
        setTimerDone(true);
      }
      if (user && result.ok && result.results.length > 0) {
        setSaveState("saving");
        try {
          const saved = await api.saveAttempt({
            skill,
            level: problem.level,
            passed: allOk && !forfeited,
            passedCount: result.results.filter((item) => item.pass).length,
            total: result.results.length,
            seconds: elapsed(deadlineRef.current, totalSeconds),
            code,
            css,
            problemId: problem.id,
            solutionViewed: forfeited,
          });
          setSaveState(saved.attempt.disqualified ? "disqualified" : "saved");
        } catch {
          setSaveState("failed");
        }
      }
    } catch {
      setOutcome({ ok: false, error: "The checker could not run your code.", results: [] });
    } finally {
      setRunning(false);
    }
  };

  const handleEditorKey = (
    event: KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    setValue: (next: string) => void,
  ) => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const el = event.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const spaces = problem.kind === "python" ? "    " : "  ";
    setValue(value.slice(0, start) + spaces + value.slice(end));
    const next = start + spaces.length;
    requestAnimationFrame(() => {
      el.selectionStart = next;
      el.selectionEnd = next;
    });
  };

  const revealSolution = () => {
    setConfirmSolution(false);
    setForfeited(true);
    setTimerDone(true);
    markForfeited(problem.id);
    setShowSolution(true);
    if (user) {
      api
        .markSolutionViewed({ problemId: problem.id, skill, level: problem.level })
        .catch(() => undefined);
    }
    window.scrollTo(0, 0);
  };

  const getNewQuestion = async () => {
    if (newQuestion === "loading") return;
    if (!forfeited && (code !== problem.starter || css !== (problem.starterCss ?? ""))) {
      const ok = window.confirm(
        "Get a new question? Your current code for this question will be cleared.",
      );
      if (!ok) return;
    }
    setNewQuestion("loading");
    setNewError("");
    try {
      const avoid = [problem.title, ...PROBLEMS.filter((item) => item.skill === skill).map((item) => item.title)];
      const next = await fetchVerifiedQuestion(skill, problem.level, avoid);
      setProblem(next);
      setCode(next.starter);
      setCss(next.starterCss ?? "");
      setOutcome(null);
      setSaveState("idle");
      setForfeited(false);
      setShowSolution(false);
      setConfirmSolution(false);
      // A new question starts this level again with a fresh timer.
      startedAt.current = Date.now();
      deadlineRef.current = Date.now() + totalSeconds * 1000;
      setSecondsLeft(totalSeconds);
      setTimerDone(false);
      setTimeUp(false);
      timeoutSavedRef.current = false;
      window.scrollTo(0, 0);
    } catch (error) {
      setNewError(
        error instanceof Error ? error.message : "Could not get a new question. Try again.",
      );
    } finally {
      setNewQuestion("idle");
    }
  };

  const header = (
    <header className="wrap flex items-center justify-between gap-4 py-4">
      <button
        type="button"
        onClick={onBack}
        className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      >
        <SkillDoctorLogo className="h-10 w-10 shrink-0 -translate-x-0.5 translate-y-[1px]" />
        <span className="font-display text-lg font-semibold tracking-tight">Skill Doctor</span>
      </button>
      <button type="button" onClick={onBack} className={GHOST_BTN}>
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
          <path d="M13 8H3M7 4 3 8l4 4" />
        </svg>
        Levels
      </button>
    </header>
  );

  const timerChip = (
    <span
      role="timer"
      aria-label={timeUp ? "Time is over" : `Time left ${formatTime(secondsLeft)}`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-[12px] leading-none",
        timeUp
          ? "border-rose-400/50 bg-rose-400/10 text-rose-100"
          : secondsLeft <= 120
            ? "border-amber-300/50 bg-amber-300/10 text-amber-100"
            : "border-white/12 bg-white/[0.04] text-white/70",
      )}
    >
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
      {timeUp ? "Time is over" : formatTime(secondsLeft)}
    </span>
  );

  // ── Solution page ──────────────────────────────────────────────────────────
  if (showSolution && hasSolution) {
    return (
      <div className={PAGE_BG}>
        {header}
        <main className="wrap max-w-[980px] pb-28 pt-4">
          <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
            Solution · {skillName} · Level {problem.level} · {levelLabel}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
            {problem.title}
          </h1>

          <div
            role="status"
            className="mt-6 rounded-2xl border border-amber-200/25 bg-amber-200/[0.07] px-4 py-3.5 text-[15px] leading-6 text-amber-50"
          >
            <span className="font-medium">You viewed the solution.</span> Your test on this question
            is over. This question no longer counts for a rank or for your certificate. You can
            still get a new question for this level.
          </div>

          {problem.solutionSteps && problem.solutionSteps.length > 0 ? (
            <section aria-labelledby="solution-steps" className="mt-10">
              <h2
                id="solution-steps"
                className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/55"
              >
                How it works
              </h2>
              <ol className="mt-3 space-y-2.5">
                {problem.solutionSteps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-base leading-7 text-white/80">
                    <span
                      aria-hidden
                      className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/15 font-mono text-[12px] text-white/70"
                    >
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section aria-labelledby="solution-code" className="mt-10">
            <h2
              id="solution-code"
              className="text-[13px] font-medium uppercase tracking-[0.16em] text-white/55"
            >
              Reference solution
            </h2>
            <div className="mt-3 space-y-4">
              <CodeBlock label={problem.fileName} code={problem.solution ?? ""} accent={accent} />
              {isHtml && problem.solutionCss?.trim() ? (
                <CodeBlock label="styles.css" code={problem.solutionCss} accent="#ff9a70" />
              ) : null}
            </div>
            <p className="mt-3 max-w-[70ch] text-sm leading-6 text-white/55">
              This is one correct way to solve the problem. Other correct solutions can look
              different.
            </p>
          </section>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => setShowSolution(false)} className={PRIMARY_BTN}>
              Back to the test
            </button>
            <button
              type="button"
              onClick={() => void getNewQuestion()}
              disabled={newQuestion === "loading"}
              className={GHOST_BTN}
            >
              {newQuestion === "loading"
                ? "Building a new question…"
                : `New question · Level ${problem.level}`}
            </button>
          </div>
          <p aria-live="polite" className="mt-3 min-h-5 text-sm leading-6 text-white/60">
            {newQuestion === "loading"
              ? "Crazy Doctor is writing a new question for this level. This can take up to a minute."
              : newError}
          </p>
        </main>
        <CrazyDoctor context={doctorContext} />
      </div>
    );
  }

  // ── Test page ──────────────────────────────────────────────────────────────
  return (
    <div className={PAGE_BG}>
      {header}

      <main className="wrap grid gap-8 pb-28 pt-4 lg:grid-cols-12 lg:gap-6">
        {/* Problem */}
        <section aria-labelledby="problem-heading" className="lg:col-span-5">
          <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
            {skillName} · Level {problem.level} · {levelLabel}
            {isAiQuestion ? " · New question" : ""}
          </p>
          <h1
            id="problem-heading"
            className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl"
          >
            {problem.title}
          </h1>
          <p className="mt-4 max-w-[52ch] text-base leading-7 text-white/70 sm:text-lg">
            {problem.statement}
          </p>

          <h2 className="mt-8 text-[13px] font-medium uppercase tracking-[0.16em] text-white/55">
            Requirements
          </h2>
          <ul className="mt-3 space-y-2">
            {problem.requirements.map((item) => (
              <li key={item} className="flex gap-3 text-base leading-6 text-white/75">
                <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-300/80" />
                {item}
              </li>
            ))}
          </ul>

          <h2 className="mt-8 text-[13px] font-medium uppercase tracking-[0.16em] text-white/55">
            Examples
          </h2>
          <div className="mt-3 space-y-2">
            {problem.examples.map((example) => (
              <div key={example.call} className="frag rounded-xl px-4 py-3 font-mono text-[13px] leading-5">
                <span className="text-white/85">{example.call}</span>
                <span className="text-white/45"> {"\u2192"} </span>
                <span className="text-orange-200">{example.result}</span>
              </div>
            ))}
          </div>

          {forfeited ? (
            <p
              role="status"
              className="mt-7 max-w-[52ch] rounded-xl border border-amber-200/25 bg-amber-200/[0.07] px-4 py-3 text-sm leading-6 text-amber-50"
            >
              You viewed the solution. This question no longer counts for a rank or your certificate.
              Ask for a new question to continue at this level.
            </p>
          ) : null}

          {confirmSolution ? (
            <div className="mt-6 max-w-[52ch] rounded-2xl border border-amber-200/25 bg-amber-200/[0.06] p-4">
              <p className="text-[15px] font-medium leading-6 text-amber-50">
                Show the full solution?
              </p>
              <p className="mt-1.5 text-sm leading-6 text-white/70">
                This ends your test on this question. You will not get a rank or a certificate for
                it. You can still try a new question at this level.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={revealSolution}
                  className="btn-primary h-10 px-4 text-sm"
                >
                  Yes, show the solution
                </button>
                <button type="button" onClick={() => setConfirmSolution(false)} className={GHOST_SM}>
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Editor and results */}
        <section aria-label="Your solution" className="lg:col-span-7">
          <div className="frag rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[13px] font-medium leading-5 text-white/65">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
                {problem.fileName}
              </span>
              {timerChip}
            </div>

            {timeUp ? (
              <p
                role="status"
                className="mt-3 rounded-xl border border-rose-300/25 bg-rose-400/10 px-3.5 py-2.5 text-sm leading-6 text-rose-50"
              >
                Time is over. Run is locked for this question. Get a new question to try Level{" "}
                {level} again with a fresh timer, or change level.
              </p>
            ) : null}

            {isHtml ? (
              <>
                <label htmlFor="solution-html" className="sr-only">
                  HTML
                </label>
                <textarea
                  id="solution-html"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  onKeyDown={(event) => handleEditorKey(event, code, setCode)}
                  readOnly={timeUp}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap="off"
                  aria-describedby="solution-hint"
                  className={cn(EDITOR_CLASS, "h-[240px]", timeUp && "cursor-not-allowed opacity-60")}
                />
                <label
                  htmlFor="solution-css"
                  className="mt-4 flex items-center gap-2 text-[13px] font-medium leading-5 text-white/65"
                >
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-orange-300" />
                  styles.css
                </label>
                <textarea
                  id="solution-css"
                  value={css}
                  onChange={(event) => setCss(event.target.value)}
                  onKeyDown={(event) => handleEditorKey(event, css, setCss)}
                  readOnly={timeUp}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap="off"
                  aria-describedby="solution-hint"
                  className={cn(EDITOR_CLASS, "h-[220px]", timeUp && "cursor-not-allowed opacity-60")}
                />
              </>
            ) : (
              <>
                <label htmlFor="solution" className="sr-only">
                  Your solution
                </label>
                <textarea
                  id="solution"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  onKeyDown={(event) => handleEditorKey(event, code, setCode)}
                  readOnly={timeUp}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap="off"
                  aria-describedby="solution-hint"
                  className={cn(EDITOR_CLASS, "h-[300px]", timeUp && "cursor-not-allowed opacity-60")}
                />
              </>
            )}
            <p id="solution-hint" className="mt-2 text-[13px] leading-5 text-white/55">
              {HINTS[problem.kind]}
            </p>

            {/* Action bar: Ask AI, View solution, New question and Run code */}
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
              {hasSolution ? (
                <button
                  type="button"
                  onClick={() => setConfirmSolution(true)}
                  disabled={confirmSolution || timeUp}
                  className={cn(GHOST_SM, "disabled:cursor-not-allowed")}
                >
                  View solution
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void getNewQuestion()}
                disabled={newQuestion === "loading"}
                className={GHOST_SM}
              >
                {newQuestion === "loading" ? "Building a new question…" : "New question"}
              </button>
              <button
                type="button"
                onClick={() => setAskSignal((value) => value + 1)}
                className="btn-ghost h-11 px-4 text-sm"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="h-4 w-4 text-orange-200"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 1.8 9.5 6.5 14.2 8 9.5 9.5 8 14.2 6.5 9.5 1.8 8 6.5 6.5Z" />
                </svg>
                Ask AI
              </button>
              <button
                type="button"
                onClick={run}
                disabled={running || timeUp}
                className="btn-primary h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-45"
              >
                {running ? "Running…" : "Run code"}
                {!running && !timeUp ? (
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5"
                    fill="currentColor"
                  >
                    <path d="M5 3.2v9.6L13 8 5 3.2Z" />
                  </svg>
                ) : null}
              </button>
            </div>
            <p aria-live="polite" className="mt-2 min-h-5 text-right text-sm leading-6 text-white/55">
              {newQuestion === "loading"
                ? `Crazy Doctor is writing a new ${levelLabel} level question. This can take up to a minute.`
                : newError}
            </p>
          </div>

          <div aria-live="polite" className="mt-4">
            {outcome ? (
              <div className="frag rounded-2xl p-4 sm:p-5">
                {!outcome.ok ? (
                  <p className="text-base leading-6 text-rose-200">{outcome.error}</p>
                ) : (
                  <>
                    <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/50">
                      Output
                    </p>
                    <p
                      className={cn(
                        "mt-2 text-base font-medium leading-6",
                        cleanPass ? "text-emerald-200" : passed ? "text-amber-100" : "text-amber-100",
                      )}
                    >
                      {passed && !cleanPass
                        ? `All ${total} tests passed, but the solution was viewed. This result gives no rank and no certificate.`
                        : cleanPass
                          ? `All ${total} tests passed. Level ${problem.level} is complete.`
                          : `${passedCount} of ${total} tests passed. Keep going.`}
                    </p>
                    <ul className="mt-4 space-y-3">
                      {outcome.results.map((result) => (
                        <li key={result.name} className="flex items-start gap-3 text-[14px] leading-6">
                          <span
                            aria-hidden
                            className={cn(
                              "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
                              result.pass
                                ? "bg-emerald-300/15 text-emerald-200"
                                : "bg-rose-300/15 text-rose-200",
                            )}
                          >
                            <svg
                              viewBox="0 0 12 12"
                              className="h-3 w-3"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              {result.pass ? (
                                <path d="M2.5 6.5 5 9 9.5 3.5" />
                              ) : (
                                <path d="M3 3l6 6M9 3l-6 6" />
                              )}
                            </svg>
                          </span>
                          <span>
                            <span className="block text-white/85">
                              {result.name}
                              <span className="sr-only">
                                {result.pass ? ": passed" : ": failed"}
                              </span>
                            </span>
                            {!result.pass ? (
                              <span className="mt-0.5 block font-mono text-[13px] leading-5 text-white/60">
                                {result.error
                                  ? result.error
                                  : `Expected ${show(result.expected)}, got ${show(result.got)}`}
                              </span>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {user ? (
                      <p className="mt-4 text-sm leading-6 text-white/60">
                        {saveState === "saving" && "Saving this result to your account…"}
                        {saveState === "saved" &&
                          (cleanPass || !passed
                            ? "This result is saved to your account."
                            : "Saved, but with no rank: the solution was viewed.")}
                        {saveState === "disqualified" &&
                          "Saved, but with no rank: the solution was viewed."}
                        {saveState === "failed" &&
                          "Could not save this result. Check the server and try again."}
                        {saveState === "idle" && "Saving this result to your account…"}
                      </p>
                    ) : passed && !forfeited ? (
                      <p className="mt-4 text-sm leading-6 text-white/60">
                        Sign in on the home page to save this result.
                      </p>
                    ) : null}
                    {cleanPass ? (
                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {problem.level < 5 ? (
                          <button
                            type="button"
                            onClick={() => onChangeLevel(problem.level + 1)}
                            className="btn-primary h-11 px-5 text-sm"
                          >
                            Next level · Level {problem.level + 1}
                          </button>
                        ) : (
                          <button type="button" onClick={onBack} className="btn-primary h-11 px-5 text-sm">
                            All levels complete · Back to levels
                          </button>
                        )}
                        <button type="button" onClick={onBack} className={GHOST_SM}>
                          Change level
                        </button>
                      </div>
                    ) : null}
                    {cleanPass ? (
                      <p className="mt-3 text-sm leading-6 text-white/55">
                        Want more practice? Use New question for a fresh problem at this level.
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            ) : (
              <div className="frag rounded-2xl p-4 sm:p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/50">
                      Tests
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {problem.tests.map((test) => (
                        <li
                          key={test.name}
                          className="flex items-start gap-2.5 text-[13px] leading-5 text-white/65"
                        >
                          <span
                            aria-hidden
                            className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                          />
                          {test.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/50">
                      Expected output
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {problem.examples.map((example) => (
                        <li
                          key={example.call}
                          className="rounded-lg border border-white/8 bg-black/30 px-3 py-2 font-mono text-[12.5px] leading-5"
                        >
                          <span className="block break-words text-white/80">{example.call}</span>
                          <span className="block break-words text-white/50">
                            {"\u2192"} <span className="text-orange-200">{example.result}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-white/50">
                  Pass every test to complete Level {problem.level} ({levelLabel}). Run code to see
                  your results here. Ask AI can give you a hint.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <CrazyDoctor context={doctorContext} openSignal={askSignal} />
    </div>
  );
}
