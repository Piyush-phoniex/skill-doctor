import type { CheckOutcome, CheckResult, TestCase } from "@/lib/problems";

interface CheckRequest {
  code: string;
  functionName: string;
  tests: TestCase[];
}

const same = (a: unknown, b: unknown) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

const describe = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** Runs the learner's JavaScript code in a worker, one test at a time. */
self.onmessage = async (event: MessageEvent<CheckRequest>) => {
  const { code, functionName, tests } = event.data;

  let fn: unknown;
  try {
    fn = new Function(
      `"use strict";\n${code}\n; return typeof ${functionName} === "function" ? ${functionName} : undefined;`,
    )();
  } catch (error) {
    self.postMessage({
      ok: false,
      error: `Your code has an error: ${describe(error)}`,
      results: [],
    } satisfies CheckOutcome);
    return;
  }

  if (typeof fn !== "function") {
    self.postMessage({
      ok: false,
      error: `No function named ${functionName} was found. Keep the starter name.`,
      results: [],
    } satisfies CheckOutcome);
    return;
  }

  const callable = fn as (...args: unknown[]) => unknown;
  const results: CheckResult[] = [];

  for (const test of tests) {
    const input = test.args ? structuredClone(test.args) : [];
    try {
      if (test.script) {
        const run = new Function(
          "fn",
          "args",
          `"use strict"; return (async () => {\n${test.script}\n})();`,
        ) as (fn: unknown, args: unknown[]) => Promise<unknown>;
        const outcome = await run(fn, input);
        if (outcome === false) throw new Error("The check did not pass.");
        results.push({ name: test.name, pass: true, expected: test.expected });
      } else {
        const got = await callable(...input);
        const pass = same(got, test.expected) && (!test.keepArgs || same(input, test.args));
        results.push({ name: test.name, pass, expected: test.expected, got });
      }
    } catch (error) {
      results.push({
        name: test.name,
        pass: false,
        expected: test.expected,
        error: describe(error),
      });
    }
  }

  self.postMessage({ ok: true, results } satisfies CheckOutcome);
};
