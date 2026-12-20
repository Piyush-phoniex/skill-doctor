import initSqlJs from "sql.js/dist/sql-wasm-inline.js";
import type { CheckOutcome, CheckResult, TestCase } from "@/lib/problems";

interface CheckRequest {
  code: string;
  schema: string;
  tests: TestCase[];
}

const ready = initSqlJs();

const describe = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const same = (a: unknown, b: unknown) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

/** Runs the learner's SQL on a fresh in-memory database for each test. */
self.onmessage = async (event: MessageEvent<CheckRequest>) => {
  const { code, schema, tests } = event.data;

  let SQL: Awaited<typeof ready>;
  try {
    SQL = await ready;
  } catch {
    self.postMessage({
      ok: false,
      error: "The SQL checker could not start in this browser.",
      results: [],
    } satisfies CheckOutcome);
    return;
  }

  const results: CheckResult[] = [];

  for (const test of tests) {
    const db = new SQL.Database();
    try {
      db.run(schema);
      if (test.seed) db.run(test.seed);
      const sets = db.exec(code);
      const last = sets[sets.length - 1];
      const got = last ? last.values : [];
      results.push({
        name: test.name,
        pass: same(got, test.rows ?? []),
        expected: test.rows ?? [],
        got,
      });
    } catch (error) {
      results.push({
        name: test.name,
        pass: false,
        expected: test.rows ?? [],
        error: describe(error),
      });
    } finally {
      db.close();
    }
  }

  self.postMessage({ ok: true, results } satisfies CheckOutcome);
};
