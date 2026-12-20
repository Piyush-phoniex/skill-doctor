import type { CheckOutcome, CheckResult, TestCase } from "@/lib/problems";
import { loadPyodide, type Pyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

interface CheckRequest {
  code: string;
  functionName: string;
  tests: TestCase[];
}

const pyodideReady = loadPyodide();

const describe = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** The last line of a traceback has the useful message. */
function lastLine(message: string) {
  const lines = message
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines[lines.length - 1] ?? message;
}

function freshGlobals(pyodide: Pyodide) {
  const dict = pyodide.globals.get("dict") as (entries?: [string, unknown][]) => unknown;
  return dict([]);
}

/** Runs the learner's Python code in Pyodide, one test at a time. */
self.onmessage = async (event: MessageEvent<CheckRequest>) => {
  const { code, functionName, tests } = event.data;

  let pyodide: Pyodide;
  try {
    pyodide = await pyodideReady;
  } catch {
    self.postMessage({
      ok: false,
      error: "Python could not load in this browser. Check your internet connection and try again.",
      results: [],
    } satisfies CheckOutcome);
    return;
  }

  // Check the code once, so a syntax error or missing function is clear.
  try {
    const globals = freshGlobals(pyodide);
    await pyodide.runPythonAsync(code, { globals });
    const found = await pyodide.runPythonAsync(
      `callable(globals().get(${JSON.stringify(functionName)}))`,
      { globals },
    );
    if (found !== true) {
      self.postMessage({
        ok: false,
        error: `No function named ${functionName} was found. Keep the starter name.`,
        results: [],
      } satisfies CheckOutcome);
      return;
    }
  } catch (error) {
    self.postMessage({
      ok: false,
      error: `Your code has an error: ${lastLine(describe(error))}`,
      results: [],
    } satisfies CheckOutcome);
    return;
  }

  const results: CheckResult[] = [];

  for (const test of tests) {
    try {
      const globals = freshGlobals(pyodide);
      await pyodide.runPythonAsync(code, { globals });

      if (test.script) {
        await pyodide.runPythonAsync(test.script, { globals });
        results.push({ name: test.name, pass: true, expected: undefined });
        continue;
      }

      const argsJson = JSON.stringify(test.args ?? []);
      const expectedJson = JSON.stringify(test.expected ?? null);
      const checkScript = `
import json as __json
import copy as __copy
__fn = globals()[${JSON.stringify(functionName)}]
__args = __json.loads(${JSON.stringify(argsJson)})
__expected = __json.loads(${JSON.stringify(expectedJson)})
__original = __copy.deepcopy(__args)
try:
    __got = __fn(*__args)
    __same_args = __args == __original
    __pass = bool(__got == __expected) and (__same_args if ${test.keepArgs ? "True" : "False"} else True)
    __out = {"pass": __pass, "got": __got, "error": None}
except Exception as __exc:
    __out = {"pass": False, "got": None, "error": str(__exc)}
__json.dumps(__out, default=str)
`;
      const raw = await pyodide.runPythonAsync(checkScript, { globals });
      const parsed = JSON.parse(String(raw)) as {
        pass: boolean;
        got: unknown;
        error: string | null;
      };
      results.push({
        name: test.name,
        pass: parsed.pass,
        expected: test.expected,
        got: parsed.got,
        error: parsed.error ?? undefined,
      });
    } catch (error) {
      results.push({
        name: test.name,
        pass: false,
        expected: test.expected,
        error: lastLine(describe(error)),
      });
    }
  }

  self.postMessage({ ok: true, results } satisfies CheckOutcome);
};
