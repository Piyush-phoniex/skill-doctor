import { runHtmlCss } from "@/lib/htmlRunner";
import type { CheckOutcome, Problem } from "@/lib/problems";

function runInWorker(
  createWorker: () => Worker,
  payload: unknown,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<CheckOutcome> {
  return new Promise((resolve) => {
    const worker = createWorker();
    let done = false;

    const finish = (result: CheckOutcome) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({ ok: false, error: timeoutMessage, results: [] });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<CheckOutcome>) => finish(event.data);
    worker.onerror = () => {
      finish({ ok: false, error: "The checker could not run your code.", results: [] });
    };
    worker.postMessage(payload);
  });
}

/** Runs the tests of a problem against code and css in browser-only sandboxes. */
export async function runChecks(problem: Problem, code: string, css: string): Promise<CheckOutcome> {
  if (problem.kind === "htmlcss") {
    return runHtmlCss(code, css, problem.tests);
  }

  if (problem.kind === "sql") {
    return runInWorker(
      () => new Worker(new URL("../lib/sql.worker.ts", import.meta.url), { type: "module" }),
      { code, schema: problem.schema ?? "", tests: problem.tests },
      8000,
      "Your query took too long. Check for a slow or endless query.",
    );
  }

  if (problem.kind === "python") {
    return runInWorker(
      () => new Worker(new URL("../lib/python.worker.ts", import.meta.url), { type: "module" }),
      { code, functionName: problem.functionName, tests: problem.tests },
      30000,
      "Your code took too long. Check for an endless loop.",
    );
  }

  return runInWorker(
    () => new Worker(new URL("../lib/checker.worker.ts", import.meta.url), { type: "module" }),
    { code, functionName: problem.functionName, tests: problem.tests },
    3000,
    "Your code took too long. Check for an endless loop.",
  );
}

/** True when the checker ran and every test passed. */
export function allTestsPassed(outcome: CheckOutcome, testCount: number): boolean {
  return (
    outcome.ok &&
    testCount > 0 &&
    outcome.results.length === testCount &&
    outcome.results.every((item) => item.pass)
  );
}
