import type { SkillId } from "@/lib/skills";

export type ProblemKind = "js" | "python" | "sql" | "htmlcss";

export interface TestCase {
  name: string;
  /** JS, DSA and Python tests: call arguments. */
  args?: unknown[];
  /** JS, DSA and Python tests: expected return value. */
  expected?: unknown;
  /** Also check that the function did not change its arguments. */
  keepArgs?: boolean;
  /** JS, DSA: async check code. Receives `fn` and `args`. Throw to fail. */
  script?: string;
  /** SQL tests: data rows for this test. */
  seed?: string;
  /** SQL tests: expected row values. */
  rows?: unknown[][];
  /** HTML/CSS tests: viewport width in px. */
  width?: number;
  /** HTML/CSS tests: check code that throws with a message on failure. */
  check?: string;
}

export interface Problem {
  id: string;
  skill: SkillId;
  level: number;
  title: string;
  statement: string;
  requirements: string[];
  examples: { call: string; result: string }[];
  kind: ProblemKind;
  /** Editor file label: solution.js, solution.py, solution.sql or index.html. */
  fileName: string;
  /** JS, DSA and Python problems: the function the tests call. */
  functionName?: string;
  starter: string;
  /** HTML/CSS problems: starter CSS. */
  starterCss?: string;
  /** SQL problems: table setup SQL. */
  schema?: string;
  tests: TestCase[];
  /** Solution page: reference code. New questions made by Crazy Doctor bring their own. */
  solution?: string;
  /** HTML/CSS problems: reference CSS for the solution page. */
  solutionCss?: string;
  /** Solution page: short steps that explain the approach. */
  solutionSteps?: string[];
}

export interface CheckResult {
  name: string;
  pass: boolean;
  expected: unknown;
  got?: unknown;
  error?: string;
}

export interface CheckOutcome {
  ok: boolean;
  error?: string;
  results: CheckResult[];
}

const SQL_L1_SCHEMA = `CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  city TEXT NOT NULL
);`;

const SQL_L2_SCHEMA = `CREATE TABLE authors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  author_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  year INTEGER NOT NULL
);`;

const SQL_L3_SCHEMA = `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer TEXT NOT NULL,
  amount INTEGER NOT NULL
);`;

const SQL_L4_SCHEMA = `CREATE TABLE scores (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  team TEXT NOT NULL,
  points INTEGER NOT NULL
);`;

const SQL_L5_SCHEMA = `CREATE TABLE logins (
  id INTEGER PRIMARY KEY,
  user TEXT NOT NULL,
  day TEXT NOT NULL
);`;

const HTML_CARD_STARTER = `<main>
  <!-- Build your profile card here. Use class "card" and class "avatar". -->
</main>
`;

const HTML_NAV_STARTER = `<nav class="nav">
  <a href="#">Home</a>
  <a href="#">Skills</a>
  <a href="#">Tests</a>
  <a href="#">About</a>
</nav>
`;

const HTML_GRID_STARTER = `<section class="grid">
  <article class="item"><h3>Card 1</h3></article>
  <article class="item"><h3>Card 2</h3></article>
  <article class="item"><h3>Card 3</h3></article>
  <article class="item"><h3>Card 4</h3></article>
  <article class="item"><h3>Card 5</h3></article>
  <article class="item"><h3>Card 6</h3></article>
</section>
`;

const HTML_FORM_STARTER = `<form class="signup">
  <h2>Create an account</h2>
  <!-- Add your fields, labels and button here. -->
</form>
`;

const HTML_DASHBOARD_STARTER = `<div class="dashboard">
  <aside class="sidebar">
    <h2>Skill Doctor</h2>
    <nav>
      <a href="#">Overview</a>
      <a href="#">Tests</a>
      <a href="#">Skills</a>
    </nav>
  </aside>
  <main class="content">
    <h1>Overview</h1>
    <section class="stats">
      <article class="stat"><p>Tests taken</p><strong>12</strong></article>
      <article class="stat"><p>Best level</p><strong>5</strong></article>
      <article class="stat"><p>Skills passed</p><strong>3</strong></article>
    </section>
  </main>
</div>
`;

const CSS_STARTER = `/* Write your styles here. */\n`;

/** One problem per skill and level: 5 skills × 5 levels = 25 problems. */
export const PROBLEMS: Problem[] = [
  // ── JavaScript ──────────────────────────────────────────────────────────
  {
    id: "js-1-sum-even",
    skill: "javascript",
    level: 1,
    kind: "js",
    fileName: "solution.js",
    title: "Sum of even numbers",
    statement:
      "Write a function sumEven(numbers) that returns the sum of every even number in an array. Return 0 when the array has no even numbers.",
    requirements: [
      "Name the function sumEven.",
      "Take one array of numbers and return one number.",
      "Count negative even numbers too.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "sumEven([1, 2, 3, 4])", result: "6" },
      { call: "sumEven([-2, 5, 7])", result: "-2" },
      { call: "sumEven([])", result: "0" },
    ],
    functionName: "sumEven",
    starter: "function sumEven(numbers) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "adds the even numbers", args: [[1, 2, 3, 4]], expected: 6 },
      { name: "returns 0 when every number is odd", args: [[5, 7, 9]], expected: 0 },
      { name: "works with negative even numbers", args: [[-2, 5, 7, -4]], expected: -6 },
      { name: "returns 0 for an empty array", args: [[]], expected: 0 },
      {
        name: "keeps the input array the same",
        args: [[2, 4, 5]],
        expected: 6,
        keepArgs: true,
      },
    ],
  },
  {
    id: "js-2-group-by-role",
    skill: "javascript",
    level: 2,
    kind: "js",
    fileName: "solution.js",
    title: "Group users by role",
    statement:
      "Write a function groupByRole(users) that takes an array of user objects. Each user has a name and a role. Return an object that maps each role to an array of names. Keep the names in their original order.",
    requirements: [
      "Name the function groupByRole.",
      "Map each role to an array of names.",
      "Keep the names in the original order.",
      "Return an empty object for an empty array.",
      "Do not change the input array.",
    ],
    examples: [
      {
        call: 'groupByRole([{ name: "Asha", role: "admin" }, { name: "Ben", role: "editor" }])',
        result: '{ admin: ["Asha"], editor: ["Ben"] }',
      },
      { call: "groupByRole([])", result: "{}" },
    ],
    functionName: "groupByRole",
    starter: "function groupByRole(users) {\n  // Write your code here.\n}\n",
    tests: [
      {
        name: "groups names by role",
        args: [
          [
            { name: "Asha", role: "admin" },
            { name: "Ben", role: "editor" },
            { name: "Chin", role: "admin" },
          ],
        ],
        expected: { admin: ["Asha", "Chin"], editor: ["Ben"] },
      },
      { name: "returns an empty object for an empty array", args: [[]], expected: {} },
      {
        name: "keeps the order of names in each role",
        args: [
          [
            { name: "Zoe", role: "writer" },
            { name: "Amy", role: "writer" },
            { name: "Lee", role: "writer" },
          ],
        ],
        expected: { writer: ["Zoe", "Amy", "Lee"] },
      },
      {
        name: "handles many roles",
        args: [
          [
            { name: "A", role: "x" },
            { name: "B", role: "y" },
            { name: "C", role: "z" },
            { name: "D", role: "y" },
          ],
        ],
        expected: { x: ["A"], y: ["B", "D"], z: ["C"] },
      },
      {
        name: "keeps the input array the same",
        args: [[{ name: "Asha", role: "admin" }]],
        expected: { admin: ["Asha"] },
        keepArgs: true,
      },
    ],
  },
  {
    id: "js-3-make-counter",
    skill: "javascript",
    level: 3,
    kind: "js",
    fileName: "solution.js",
    title: "Create a counter",
    statement:
      "Write a function makeCounter(start) that returns another function. Each time the returned function is called, it adds 1 to the count and returns the new count. Two counters made by makeCounter must count on their own.",
    requirements: [
      "Name the function makeCounter.",
      "makeCounter(start) returns a function.",
      "Each call to the returned function adds 1 and returns the new count.",
      "Each counter keeps its own count.",
    ],
    examples: [
      { call: "const c = makeCounter(10); c(); c()", result: "11, then 12" },
      { call: "const c = makeCounter(0); c()", result: "1" },
    ],
    functionName: "makeCounter",
    starter: "function makeCounter(start) {\n  // Write your code here.\n}\n",
    tests: [
      {
        name: "returns a function",
        script: `
const counter = fn(5);
if (typeof counter !== "function") throw new Error("makeCounter should return a function.");
if (counter() !== 6) throw new Error("The first call should return 6.");
`,
      },
      {
        name: "counts up from the start value",
        script: `
const counter = fn(10);
if (counter() !== 11) throw new Error("The first call should return 11.");
if (counter() !== 12) throw new Error("The second call should return 12.");
if (counter() !== 13) throw new Error("The third call should return 13.");
`,
      },
      {
        name: "each counter keeps its own count",
        script: `
const a = fn(0);
const b = fn(100);
a();
a();
if (a() !== 3) throw new Error("The counter that started at 0 should return 3 on its third call.");
if (b() !== 101) throw new Error("A separate counter should not change when another counter is used.");
`,
      },
      {
        name: "works with a negative start value",
        script: `
const counter = fn(-3);
if (counter() !== -2) throw new Error("The first call should return -2.");
if (counter() !== -1) throw new Error("The second call should return -1.");
`,
      },
    ],
  },
  {
    id: "js-4-double-later",
    skill: "javascript",
    level: 4,
    kind: "js",
    fileName: "solution.js",
    title: "Double numbers later",
    statement:
      "Write a function doubleLater(numbers, delayMs) that returns a Promise. After delayMs milliseconds, the Promise resolves with a new array where every number is doubled. Do not change the input array.",
    requirements: [
      "Name the function doubleLater.",
      "Return a Promise that resolves after delayMs milliseconds.",
      "The Promise resolves to a new array with every number doubled.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "await doubleLater([1, 2, 3], 5)", result: "[2, 4, 6]" },
      { call: "await doubleLater([], 0)", result: "[]" },
    ],
    functionName: "doubleLater",
    starter: "function doubleLater(numbers, delayMs) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "doubles the numbers", args: [[1, 2, 3], 5], expected: [2, 4, 6] },
      { name: "works with an empty array", args: [[], 0], expected: [] },
      { name: "works with negative and zero values", args: [[-5, 0], 10], expected: [-10, 0] },
      {
        name: "keeps the input array the same",
        args: [[4, 5], 5],
        expected: [8, 10],
        keepArgs: true,
      },
      {
        name: "returns a Promise with a new array",
        script: `
const input = [3];
const promise = fn(input, 5);
if (!promise || typeof promise.then !== "function") throw new Error("doubleLater should return a Promise.");
const got = await promise;
if (JSON.stringify(got) !== "[6]") throw new Error("The Promise should resolve to [6].");
if (got === input) throw new Error("Return a new array. Do not return the input array.");
`,
      },
    ],
  },
  {
    id: "js-5-retry",
    skill: "javascript",
    level: 5,
    kind: "js",
    fileName: "solution.js",
    title: "Retry an async task",
    statement:
      "Write an async function retry(task, attempts). The task is a function that returns a Promise. retry calls task until it resolves, and tries at most attempts times. If it resolves, return that value. If every try fails, throw the last error.",
    requirements: [
      "Name the function retry.",
      "Call task until its Promise resolves, up to attempts times in total.",
      "Return the resolved value.",
      "Throw the last error when every try fails.",
    ],
    examples: [
      { call: "await retry(async () => 42, 3)", result: "42" },
      { call: "await retry(alwaysFails, 2)", result: "throws the last error" },
    ],
    functionName: "retry",
    starter: "async function retry(task, attempts) {\n  // Write your code here.\n}\n",
    tests: [
      {
        name: "returns the value when the task works first time",
        script: `
let calls = 0;
const value = await fn(async () => {
  calls += 1;
  return "done";
}, 3);
if (value !== "done") throw new Error("retry should resolve with the task result.");
if (calls !== 1) throw new Error("A task that works first time should run once.");
`,
      },
      {
        name: "tries again when the task fails",
        script: `
let calls = 0;
const value = await fn(async () => {
  calls += 1;
  if (calls < 3) throw new Error("not yet");
  return 42;
}, 4);
if (value !== 42) throw new Error("retry should resolve with 42.");
if (calls !== 3) throw new Error("The task should run 3 times.");
`,
      },
      {
        name: "throws the last error when every try fails",
        script: `
let calls = 0;
let rejected = false;
let message = "";
try {
  await fn(async () => {
    calls += 1;
    throw new Error("boom");
  }, 3);
} catch (error) {
  rejected = true;
  message = error instanceof Error ? error.message : String(error);
}
if (!rejected) throw new Error("retry should reject when every try fails.");
if (calls !== 3) throw new Error("The task should run exactly 3 times. It ran " + calls + " times.");
if (message !== "boom") throw new Error("retry should reject with the last error. Got: " + message);
`,
      },
      {
        name: "stops after one try when attempts is 1",
        script: `
let calls = 0;
let rejected = false;
let message = "";
try {
  await fn(async () => {
    calls += 1;
    throw new Error("stop");
  }, 1);
} catch (error) {
  rejected = true;
  message = error instanceof Error ? error.message : String(error);
}
if (!rejected) throw new Error("retry should reject when every try fails.");
if (calls !== 1) throw new Error("With attempts = 1 the task should run once. It ran " + calls + " times.");
if (message !== "stop") throw new Error("retry should reject with the task error.");
`,
      },
    ],
  },

  // ── DSA (JavaScript) ─────────────────────────────────────────────────────
  {
    id: "dsa-1-find-index",
    skill: "dsa",
    level: 1,
    kind: "js",
    fileName: "solution.js",
    title: "Find a number",
    statement:
      "Write a function findIndex(numbers, target) that returns the index of the first target in the array. Return -1 when the target is not in the array.",
    requirements: [
      "Name the function findIndex.",
      "Return the index of the first matching number.",
      "Return -1 when the target is missing.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "findIndex([4, 9, 1, 9], 9)", result: "1" },
      { call: "findIndex([1, 2, 3], 5)", result: "-1" },
    ],
    functionName: "findIndex",
    starter: "function findIndex(numbers, target) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "finds the first matching number", args: [[4, 9, 1, 9], 9], expected: 1 },
      { name: "returns -1 when the target is missing", args: [[1, 2, 3], 5], expected: -1 },
      { name: "works with an empty array", args: [[], 1], expected: -1 },
      { name: "works with zero and negative numbers", args: [[-3, 0, 5], 0], expected: 1 },
      { name: "works with one item", args: [[7], 7], expected: 0 },
      {
        name: "keeps the input array the same",
        args: [[2, 3, 4], 4],
        expected: 2,
        keepArgs: true,
      },
    ],
  },
  {
    id: "dsa-2-two-sum",
    skill: "dsa",
    level: 2,
    kind: "js",
    fileName: "solution.js",
    title: "Two numbers that add up",
    statement:
      "Write a function twoSum(numbers, target) that returns the indices of two numbers that add up to target. Return the first pair found when you check the first index from left to right, then the second index from left to right. Return an empty array when no pair exists.",
    requirements: [
      "Name the function twoSum.",
      "Return two indices as [i, j] with i < j.",
      "Return the first pair found in left-to-right order.",
      "Return [] when no pair adds up to target.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "twoSum([2, 7, 11, 15], 9)", result: "[0, 1]" },
      { call: "twoSum([1, 2, 3], 10)", result: "[]" },
    ],
    functionName: "twoSum",
    starter: "function twoSum(numbers, target) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "finds a pair", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { name: "finds a pair in the middle", args: [[3, 2, 4], 6], expected: [1, 2] },
      { name: "works with two equal numbers", args: [[3, 3], 6], expected: [0, 1] },
      { name: "returns [] when no pair exists", args: [[1, 2, 3], 10], expected: [] },
      { name: "returns the first pair in order", args: [[1, 4, 2, 3], 5], expected: [0, 1] },
      {
        name: "keeps the input array the same",
        args: [[5, 1, 4], 9],
        expected: [0, 2],
        keepArgs: true,
      },
    ],
  },
  {
    id: "dsa-3-binary-search",
    skill: "dsa",
    level: 3,
    kind: "js",
    fileName: "solution.js",
    title: "Binary search",
    statement:
      "Write a function binarySearch(sorted, target) that finds target in a sorted array of numbers in ascending order. Return its index, or -1 when target is not in the array.",
    requirements: [
      "Name the function binarySearch.",
      "The input array is sorted from small to large.",
      "Return the index of target, or -1.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "binarySearch([1, 3, 5, 7, 9], 7)", result: "3" },
      { call: "binarySearch([1, 3, 5, 7, 9], 4)", result: "-1" },
    ],
    functionName: "binarySearch",
    starter: "function binarySearch(sorted, target) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "finds a number in the middle", args: [[1, 3, 5, 7, 9], 7], expected: 3 },
      { name: "finds the first number", args: [[1, 3, 5, 7, 9], 1], expected: 0 },
      { name: "finds the last number", args: [[1, 3, 5, 7, 9], 9], expected: 4 },
      { name: "returns -1 when the target is missing", args: [[1, 3, 5, 7, 9], 4], expected: -1 },
      { name: "works with an empty array", args: [[], 3], expected: -1 },
      { name: "works with one item", args: [[5], 5], expected: 0 },
      {
        name: "keeps the input array the same",
        args: [[2, 4, 6, 8], 6],
        expected: 2,
        keepArgs: true,
      },
    ],
  },
  {
    id: "dsa-4-count-islands",
    skill: "dsa",
    level: 4,
    kind: "js",
    fileName: "solution.js",
    title: "Count islands",
    statement:
      "You have a grid of strings. Each string is one row, made of \"1\" (land) and \"0\" (water). An island is land that touches other land above, below, left or right. Corners do not count as touching. Write a function countIslands(grid) that returns the number of islands.",
    requirements: [
      "Name the function countIslands.",
      "Connect land only up, down, left and right.",
      "Return the number of separate islands.",
      "Return 0 for an empty grid or a grid with no land.",
      "Do not change the input array.",
    ],
    examples: [
      { call: 'countIslands(["110", "010", "001"])', result: "2" },
      { call: 'countIslands(["000"])', result: "0" },
    ],
    functionName: "countIslands",
    starter: "function countIslands(grid) {\n  // Write your code here.\n}\n",
    tests: [
      { name: "counts two islands", args: [["110", "010", "001"]], expected: 2 },
      { name: "joins land through the middle", args: [["111", "010", "111"]], expected: 1 },
      { name: "corners do not connect", args: [["101", "010", "101"]], expected: 5 },
      { name: "returns 0 for an empty grid", args: [[]], expected: 0 },
      { name: "returns 0 when there is no land", args: [["000", "000"]], expected: 0 },
      {
        name: "keeps the input array the same",
        args: [["10", "01"]],
        expected: 2,
        keepArgs: true,
      },
    ],
  },
  {
    id: "dsa-5-longest-increasing",
    skill: "dsa",
    level: 5,
    kind: "js",
    fileName: "solution.js",
    title: "Longest increasing subsequence",
    statement:
      "Write a function longestIncreasing(numbers) that returns the length of the longest strictly increasing subsequence. A subsequence keeps the order of the array, but the numbers do not need to be next to each other.",
    requirements: [
      "Name the function longestIncreasing.",
      "Numbers in the subsequence must go up, and each one must be larger than the one before it.",
      "Return the length, not the subsequence.",
      "Return 0 for an empty array.",
      "Do not change the input array.",
    ],
    examples: [
      { call: "longestIncreasing([10, 9, 2, 5, 3, 7, 101, 18])", result: "4" },
      { call: "longestIncreasing([7, 7, 7])", result: "1" },
    ],
    functionName: "longestIncreasing",
    starter: "function longestIncreasing(numbers) {\n  // Write your code here.\n}\n",
    tests: [
      {
        name: "finds the longest subsequence",
        args: [[10, 9, 2, 5, 3, 7, 101, 18]],
        expected: 4,
      },
      { name: "works with mixed order", args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
      { name: "equal numbers are not increasing", args: [[7, 7, 7]], expected: 1 },
      { name: "returns 0 for an empty array", args: [[]], expected: 0 },
      { name: "works with a sorted array", args: [[1, 2, 3]], expected: 3 },
      {
        name: "keeps the input array the same",
        args: [[3, 1, 2]],
        expected: 2,
        keepArgs: true,
      },
    ],
  },

  // ── Python ───────────────────────────────────────────────────────────────
  {
    id: "py-1-count-vowels",
    skill: "python",
    level: 1,
    kind: "python",
    fileName: "solution.py",
    title: "Count vowels",
    statement:
      "Write a function count_vowels(text) that returns how many vowels are in text. The vowels are a, e, i, o and u, in upper or lower case. The letter y is not a vowel.",
    requirements: [
      "Name the function count_vowels.",
      "Count a, e, i, o and u only.",
      "Ignore upper and lower case.",
      "Return 0 for an empty string.",
    ],
    examples: [
      { call: 'count_vowels("Hello")', result: "2" },
      { call: 'count_vowels("PYTHON")', result: "1" },
    ],
    functionName: "count_vowels",
    starter: "def count_vowels(text):\n    # Write your code here.\n    pass\n",
    tests: [
      { name: "counts vowels in a word", args: ["Hello"], expected: 2 },
      { name: "ignores upper and lower case", args: ["PYTHON"], expected: 1 },
      { name: "y is not a vowel", args: ["sky"], expected: 0 },
      { name: "returns 0 for an empty string", args: [""], expected: 0 },
      { name: "counts vowels in a sentence", args: ["A quick brown fox"], expected: 5 },
    ],
  },
  {
    id: "py-2-word-counts",
    skill: "python",
    level: 2,
    kind: "python",
    fileName: "solution.py",
    title: "Count words",
    statement:
      "Write a function word_counts(words) that takes a list of words and returns a dict. Each key is a word and each value is how many times that word is in the list.",
    requirements: [
      "Name the function word_counts.",
      "Return a dict of word: count.",
      "Return an empty dict for an empty list.",
      "Do not change the input list.",
    ],
    examples: [
      { call: 'word_counts(["a", "b", "a"])', result: '{"a": 2, "b": 1}' },
      { call: "word_counts([])", result: "{}" },
    ],
    functionName: "word_counts",
    starter: "def word_counts(words):\n    # Write your code here.\n    pass\n",
    tests: [
      { name: "counts each word", args: [["a", "b", "a"]], expected: { a: 2, b: 1 } },
      { name: "returns an empty dict for an empty list", args: [[]], expected: {} },
      { name: "works with one word", args: [["go"]], expected: { go: 1 } },
      { name: "works when every word is the same", args: [["x", "x", "x"]], expected: { x: 3 } },
      {
        name: "counts a longer list",
        args: [["red", "blue", "red", "green", "blue", "red"]],
        expected: { red: 3, blue: 2, green: 1 },
      },
    ],
  },
  {
    id: "py-3-bank-account",
    skill: "python",
    level: 3,
    kind: "python",
    fileName: "solution.py",
    title: "Bank account class",
    statement:
      "Write a class BankAccount. A new account starts with balance 0, or with the start value you give it. It has a deposit(amount) method, a withdraw(amount) method and a balance attribute. withdraw(amount) must raise ValueError when amount is more than the balance, and the balance must stay the same.",
    requirements: [
      "Name the class BankAccount.",
      "BankAccount() starts at 0. BankAccount(100) starts at 100.",
      "deposit(amount) adds to balance. withdraw(amount) takes from balance.",
      "withdraw raises ValueError when the amount is too large.",
      "A failed withdraw does not change the balance.",
    ],
    examples: [
      { call: "a = BankAccount(100); a.deposit(50)", result: "a.balance is 150" },
      { call: "a = BankAccount(20); a.withdraw(50)", result: "raises ValueError" },
    ],
    functionName: "BankAccount",
    starter:
      "class BankAccount:\n    def __init__(self, balance=0):\n        # Write your code here.\n        pass\n\n    def deposit(self, amount):\n        # Write your code here.\n        pass\n\n    def withdraw(self, amount):\n        # Write your code here.\n        pass\n",
    tests: [
      {
        name: "adds and takes money",
        script: `account = BankAccount(100)
account.deposit(50)
assert account.balance == 150, f"Expected balance 150 after deposit, got {account.balance}."
account.withdraw(30)
assert account.balance == 120, f"Expected balance 120 after withdraw, got {account.balance}."`,
      },
      {
        name: "starts at 0 when no value is given",
        script: `account = BankAccount()
assert account.balance == 0, f"Expected a new account to have balance 0, got {account.balance}."`,
      },
      {
        name: "raises ValueError when the amount is too large",
        script: `account = BankAccount(20)
try:
    account.withdraw(50)
except ValueError:
    pass
else:
    raise AssertionError("withdraw(50) should raise ValueError when the balance is 20.")
assert account.balance == 20, "A failed withdraw must not change the balance."`,
      },
      {
        name: "can withdraw the full balance",
        script: `account = BankAccount(30)
account.withdraw(30)
assert account.balance == 0, f"Expected balance 0 after taking all the money, got {account.balance}."`,
      },
    ],
  },
  {
    id: "py-4-running-total",
    skill: "python",
    level: 4,
    kind: "python",
    fileName: "solution.py",
    title: "Running total generator",
    statement:
      "Write a function running_total(numbers) that returns a generator. It yields the running total after each number: the first value is the first number, the next value is the first two added, and so on.",
    requirements: [
      "Name the function running_total.",
      "Return a generator. Use yield.",
      "Yield one running total for each number.",
      "An empty list yields nothing.",
    ],
    examples: [
      { call: "list(running_total([1, 2, 3]))", result: "[1, 3, 6]" },
      { call: "list(running_total([]))", result: "[]" },
    ],
    functionName: "running_total",
    starter: "def running_total(numbers):\n    # Write your code here.\n    pass\n",
    tests: [
      { name: "yields running totals", script: `assert list(running_total([1, 2, 3])) == [1, 3, 6], "Expected [1, 3, 6]."` },
      { name: "yields nothing for an empty list", script: `assert list(running_total([])) == [], "Expected an empty result."` },
      {
        name: "works with negative numbers and zero",
        script: `assert list(running_total([5, -2, 0])) == [5, 3, 3], "Expected [5, 3, 3]."`,
      },
      {
        name: "returns a generator",
        script: `import types
result = running_total([1, 2])
assert isinstance(result, types.GeneratorType), "running_total should return a generator. Use yield."
assert list(result) == [1, 3], "Expected [1, 3]."`,
      },
    ],
  },
  {
    id: "py-5-count-calls",
    skill: "python",
    level: 5,
    kind: "python",
    fileName: "solution.py",
    title: "Count calls decorator",
    statement:
      "Write a decorator count_calls. It wraps a function, returns the same result as the function, and counts how many times the function was called. Store the count on the wrapper as .calls. The count starts at 0.",
    requirements: [
      "Name the decorator count_calls.",
      "The wrapped function returns the same result as the original.",
      "The wrapper has a .calls attribute.",
      "calls starts at 0 and goes up by 1 for each call.",
      "Each wrapped function has its own count.",
    ],
    examples: [
      { call: "f = count_calls(add)", result: "f.calls starts at 0" },
      { call: "f(2, 3)", result: "returns 5, and f.calls is 1" },
    ],
    functionName: "count_calls",
    starter: "def count_calls(func):\n    # Write your code here.\n    pass\n",
    tests: [
      {
        name: "returns the result and counts calls",
        script: `def add(a, b):
    return a + b
counted = count_calls(add)
assert counted(2, 3) == 5, "The wrapped function should return the original result."
assert counted(4, 4) == 8, "The wrapped function should keep working on later calls."
assert counted.calls == 2, f"Expected calls to be 2, got {counted.calls}."`,
      },
      {
        name: "starts at 0 before the first call",
        script: `def hello():
    return "hi"
counted = count_calls(hello)
assert counted.calls == 0, "calls should start at 0 before the first call."
counted()
assert counted.calls == 1, "calls should be 1 after one call."`,
      },
      {
        name: "each wrapped function has its own count",
        script: `@count_calls
def one():
    return 1

@count_calls
def two():
    return 2

one()
two()
two()
assert one.calls == 1, "One should have its own count of 1."
assert two.calls == 2, "Two should have its own count of 2."`,
      },
    ],
  },

  // ── SQL ──────────────────────────────────────────────────────────────────
  {
    id: "sql-1-top-students",
    skill: "sql",
    level: 1,
    kind: "sql",
    fileName: "solution.sql",
    title: "Top students",
    statement:
      "The students table has id, name, score and city. Write one query that returns name and score for every student with a score of 80 or more. Sort by score from high to low, then by name from A to Z.",
    requirements: [
      "Return the columns name and score.",
      "Keep only students with a score of 80 or more.",
      "Sort by score from high to low.",
      "When scores are equal, sort by name from A to Z.",
    ],
    examples: [
      { call: "student (Asha, 92), (Ben, 78)", result: '("Asha", 92)' },
      { call: "no student has 80 or more", result: "no rows" },
    ],
    schema: SQL_L1_SCHEMA,
    starter:
      "SELECT name, score\nFROM students\nORDER BY name;\n",
    tests: [
      {
        name: "keeps students with 80 or more",
        seed: `INSERT INTO students (id, name, score, city) VALUES
          (1, 'Asha', 92, 'Pune'),
          (2, 'Ben', 78, 'Mumbai'),
          (3, 'Chin', 85, 'Pune'),
          (4, 'Dev', 80, 'Delhi');`,
        rows: [
          ["Asha", 92],
          ["Chin", 85],
          ["Dev", 80],
        ],
      },
      {
        name: "returns no rows when every score is below 80",
        seed: `INSERT INTO students (id, name, score, city) VALUES
          (1, 'Asha', 79, 'Pune'),
          (2, 'Ben', 50, 'Mumbai');`,
        rows: [],
      },
      {
        name: "sorts by score, then by name",
        seed: `INSERT INTO students (id, name, score, city) VALUES
          (1, 'Zoe', 88, 'X'),
          (2, 'Amy', 88, 'Y'),
          (3, 'Rob', 95, 'Z');`,
        rows: [
          ["Rob", 95],
          ["Amy", 88],
          ["Zoe", 88],
        ],
      },
      {
        name: "returns no rows for an empty table",
        rows: [],
      },
      {
        name: "keeps every score from 80 to 100",
        seed: `INSERT INTO students (id, name, score, city) VALUES
          (1, 'A', 80, 'X'),
          (2, 'B', 100, 'Y'),
          (3, 'C', 81, 'Z');`,
        rows: [
          ["B", 100],
          ["C", 81],
          ["A", 80],
        ],
      },
    ],
  },
  {
    id: "sql-2-books-with-authors",
    skill: "sql",
    level: 2,
    kind: "sql",
    fileName: "solution.sql",
    title: "Books and authors",
    statement:
      "The authors table has id and name. The books table has id, author_id, title and year. Write one query that returns title and the author's name for every book published in 2015 or later. Sort by year from newest to oldest, then by title from A to Z.",
    requirements: [
      "Join books to authors with books.author_id = authors.id.",
      "Return title and author name.",
      "Keep only books with year 2015 or more.",
      "Sort by year from newest to oldest, then title A to Z.",
    ],
    examples: [
      { call: "Deep Water by Asha (2018)", result: '("Deep Water", "Asha")' },
      { call: "book from 2010", result: "not returned" },
    ],
    schema: SQL_L2_SCHEMA,
    starter:
      "SELECT books.title, authors.name\nFROM books\nJOIN authors ON authors.id = books.author_id\nORDER BY books.title;\n",
    tests: [
      {
        name: "joins titles and author names from 2015 on",
        seed: `INSERT INTO authors (id, name) VALUES (1, 'Asha'), (2, 'Ben'), (3, 'Chin');
          INSERT INTO books (id, author_id, title, year) VALUES
          (1, 1, 'Deep Water', 2018),
          (2, 2, 'Old Road', 2010),
          (3, 1, 'Blue Sky', 2020),
          (4, 3, 'New Dawn', 2015);`,
        rows: [
          ["Blue Sky", "Asha"],
          ["Deep Water", "Asha"],
          ["New Dawn", "Chin"],
        ],
      },
      {
        name: "returns no rows when every book is old",
        seed: `INSERT INTO authors (id, name) VALUES (1, 'Asha');
          INSERT INTO books (id, author_id, title, year) VALUES (1, 1, 'Old Road', 2014);`,
        rows: [],
      },
      {
        name: "sorts by year, then by title",
        seed: `INSERT INTO authors (id, name) VALUES (1, 'Asha'), (2, 'Ben');
          INSERT INTO books (id, author_id, title, year) VALUES
          (1, 2, 'Zebra', 2021),
          (2, 1, 'Apple', 2021),
          (3, 2, 'Middle', 2019);`,
        rows: [
          ["Apple", "Asha"],
          ["Zebra", "Ben"],
          ["Middle", "Ben"],
        ],
      },
      {
        name: "returns no rows for empty tables",
        rows: [],
      },
      {
        name: "returns an author with two books",
        seed: `INSERT INTO authors (id, name) VALUES (1, 'Dana');
          INSERT INTO books (id, author_id, title, year) VALUES
          (1, 1, 'First', 2022),
          (2, 1, 'Second', 2017);`,
        rows: [
          ["First", "Dana"],
          ["Second", "Dana"],
        ],
      },
    ],
  },
  {
    id: "sql-3-big-spenders",
    skill: "sql",
    level: 3,
    kind: "sql",
    fileName: "solution.sql",
    title: "Customers with big totals",
    statement:
      "The orders table has id, customer and amount. Write one query that returns customer and the total of their orders as total. Keep only customers whose total is more than 100. Sort by total from high to low, then by customer from A to Z.",
    requirements: [
      "Group the orders by customer.",
      "Return customer and SUM(amount) as total.",
      "Keep only totals more than 100. A total of exactly 100 is not included.",
      "Sort by total from high to low, then customer A to Z.",
    ],
    examples: [
      { call: "Dana has orders 60 and 50", result: '("Dana", 110) returned' },
      { call: "Amy has one order of 100", result: "not returned" },
    ],
    schema: SQL_L3_SCHEMA,
    starter:
      "SELECT customer, SUM(amount) AS total\nFROM orders\nGROUP BY customer\nORDER BY customer;\n",
    tests: [
      {
        name: "adds orders for each customer",
        seed: `INSERT INTO orders (id, customer, amount) VALUES
          (1, 'Dana', 60),
          (2, 'Omar', 40),
          (3, 'Dana', 50),
          (4, 'Lee', 120);`,
        rows: [
          ["Lee", 120],
          ["Dana", 110],
        ],
      },
      {
        name: "a total of exactly 100 is not included",
        seed: `INSERT INTO orders (id, customer, amount) VALUES
          (1, 'Amy', 40),
          (2, 'Amy', 60),
          (3, 'Ben', 101);`,
        rows: [["Ben", 101]],
      },
      {
        name: "sorts equal totals by customer",
        seed: `INSERT INTO orders (id, customer, amount) VALUES
          (1, 'Zoe', 150),
          (2, 'Amy', 90),
          (3, 'Amy', 60);`,
        rows: [
          ["Amy", 150],
          ["Zoe", 150],
        ],
      },
      {
        name: "a customer with one big order is included",
        seed: `INSERT INTO orders (id, customer, amount) VALUES (1, 'Kim', 200);`,
        rows: [["Kim", 200]],
      },
      {
        name: "returns no rows for an empty table",
        rows: [],
      },
    ],
  },
  {
    id: "sql-4-team-rank",
    skill: "sql",
    level: 4,
    kind: "sql",
    fileName: "solution.sql",
    title: "Rank players in each team",
    statement:
      "The scores table has id, name, team and points. Write one query that returns team, name, points and the player's rank in their team by points. The highest points get rank 1. Players with the same points share a rank, and the next rank skips a number (1, 1, 3). Sort by team A to Z, then points from high to low, then name A to Z.",
    requirements: [
      "Return team, name, points and rank.",
      "Rank inside each team by points, highest is 1.",
      "Equal points share a rank. Use RANK, not ROW_NUMBER.",
      "Sort by team A to Z, then points high to low, then name A to Z.",
    ],
    examples: [
      { call: "Alice 90, Bob 80, Cara 80 in team A", result: "Alice 1, Bob 2, Cara 2" },
      { call: "Dan 70 in team A", result: "Dan 4" },
    ],
    schema: SQL_L4_SCHEMA,
    starter:
      "SELECT team, name, points, 0 AS rank\nFROM scores\nORDER BY team, points DESC;\n",
    tests: [
      {
        name: "ranks each team on its own",
        seed: `INSERT INTO scores (name, team, points) VALUES
          ('Alice', 'A', 90),
          ('Bob', 'A', 80),
          ('Cara', 'A', 80),
          ('Dan', 'A', 70),
          ('Eve', 'B', 100),
          ('Fay', 'B', 50);`,
        rows: [
          ["A", "Alice", 90, 1],
          ["A", "Bob", 80, 2],
          ["A", "Cara", 80, 2],
          ["A", "Dan", 70, 4],
          ["B", "Eve", 100, 1],
          ["B", "Fay", 50, 2],
        ],
      },
      {
        name: "a single player gets rank 1",
        seed: `INSERT INTO scores (name, team, points) VALUES ('Zoe', 'A', 10);`,
        rows: [["A", "Zoe", 10, 1]],
      },
      {
        name: "equal top scores share rank 1, then skip to 3",
        seed: `INSERT INTO scores (name, team, points) VALUES
          ('X', 'A', 50),
          ('Y', 'A', 50),
          ('Z', 'A', 40);`,
        rows: [
          ["A", "X", 50, 1],
          ["A", "Y", 50, 1],
          ["A", "Z", 40, 3],
        ],
      },
      {
        name: "ranks restart at 1 for another team",
        seed: `INSERT INTO scores (name, team, points) VALUES
          ('A1', 'A', 10),
          ('A2', 'A', 5),
          ('B1', 'B', 9),
          ('B2', 'B', 9);`,
        rows: [
          ["A", "A1", 10, 1],
          ["A", "A2", 5, 2],
          ["B", "B1", 9, 1],
          ["B", "B2", 9, 1],
        ],
      },
      {
        name: "returns no rows for an empty table",
        rows: [],
      },
    ],
  },
  {
    id: "sql-5-longest-streak",
    skill: "sql",
    level: 5,
    kind: "sql",
    fileName: "solution.sql",
    title: "Longest login streak",
    statement:
      "The logins table has id, user and day. day is a date as text in the form YYYY-MM-DD. Each user has at most one row per day. Write one query that returns user and longest: the length of that user's longest run of logins on consecutive days. Sort by longest from high to low, then by user A to Z.",
    requirements: [
      "Return user and longest.",
      "A streak is logins on one day after another. Months and years can change inside a streak.",
      "Return each user's longest streak as a number.",
      "Sort by longest from high to low, then user A to Z.",
    ],
    examples: [
      { call: "Asha logs in on Jan 1, 2, 3 and 5", result: '("Asha", 3)' },
      { call: "Ben logs in on Jan 10 and 11", result: '("Ben", 2)' },
    ],
    schema: SQL_L5_SCHEMA,
    starter:
      "SELECT user, 0 AS longest\nFROM logins\nGROUP BY user\nORDER BY user;\n",
    tests: [
      {
        name: "finds the longest streak for each user",
        seed: `INSERT INTO logins (user, day) VALUES
          ('Asha', '2026-01-01'),
          ('Asha', '2026-01-02'),
          ('Asha', '2026-01-03'),
          ('Asha', '2026-01-05'),
          ('Ben', '2026-02-10'),
          ('Ben', '2026-02-11');`,
        rows: [
          ["Asha", 3],
          ["Ben", 2],
        ],
      },
      {
        name: "sorts equal streaks by user",
        seed: `INSERT INTO logins (user, day) VALUES
          ('Cara', '2026-03-01'),
          ('Cara', '2026-03-02'),
          ('Dev', '2026-03-05'),
          ('Dev', '2026-03-06');`,
        rows: [
          ["Cara", 2],
          ["Dev", 2],
        ],
      },
      {
        name: "one login gives a streak of 1",
        seed: `INSERT INTO logins (user, day) VALUES
          ('Zara', '2026-04-01'),
          ('Amy', '2026-04-01');`,
        rows: [
          ["Amy", 1],
          ["Zara", 1],
        ],
      },
      {
        name: "a streak can cross a month change",
        seed: `INSERT INTO logins (user, day) VALUES
          ('Asha', '2026-01-30'),
          ('Asha', '2026-01-31'),
          ('Asha', '2026-02-01');`,
        rows: [["Asha", 3]],
      },
      {
        name: "returns no rows for an empty table",
        rows: [],
      },
    ],
  },

  // ── HTML & CSS ────────────────────────────────────────────────────────────
  {
    id: "html-1-profile-card",
    skill: "html-css",
    level: 1,
    kind: "htmlcss",
    fileName: "index.html",
    title: "Profile card",
    statement:
      "Build a profile card in HTML and CSS. Use one element with class card, and an element with class avatar that shows the letters AR. The card shows the name Ananya Rao in an h2, and the role Frontend Developer.",
    requirements: [
      "Use one element with class card, 280px to 420px wide.",
      "Give the card a border radius of at least 12px and padding of at least 16px on every side.",
      "Put the name Ananya Rao in an h2 inside the card.",
      "Show Frontend Developer inside the card.",
      "Make the avatar a square of at least 56px, as a circle, with the letters AR.",
    ],
    examples: [
      { call: "Card width", result: "280px to 420px" },
      { call: "Avatar", result: "a 56px circle with AR" },
    ],
    starter: HTML_CARD_STARTER,
    starterCss: CSS_STARTER,
    tests: [
      {
        name: "has one card of the right width",
        width: 900,
        check: `const cards = document.querySelectorAll(".card");
must(cards.length === 1, "Add one element with class card. Found " + cards.length + ".");
const box = el(".card").getBoundingClientRect();
must(box.width >= 280 && box.width <= 420, "The card width should be from 280px to 420px. It is " + Math.round(box.width) + "px.");`,
      },
      {
        name: "has rounded corners",
        width: 900,
        check: `const style = getComputedStyle(el(".card"));
const radii = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(parseFloat);
must(radii.every(function (value) { return value >= 12; }), "Give the card rounded corners of at least 12px on every corner.");`,
      },
      {
        name: "has padding on every side",
        width: 900,
        check: `const style = getComputedStyle(el(".card"));
const sides = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(parseFloat);
must(sides.every(function (value) { return value >= 16; }), "Give the card padding of at least 16px on every side.");`,
      },
      {
        name: "shows the name and the role",
        width: 900,
        check: `const name = el(".card h2").textContent.replace(/\\s+/g, " ").trim();
must(name === "Ananya Rao", 'Put the name "Ananya Rao" in an h2 inside the card.');
const text = el(".card").textContent;
must(text.includes("Frontend Developer"), "Show the role Frontend Developer on the card.");`,
      },
      {
        name: "has a round avatar with AR",
        width: 900,
        check: `const avatar = el(".avatar");
const box = avatar.getBoundingClientRect();
must(box.width >= 56 && box.height >= 56, "Make the avatar at least 56px by 56px. It is " + Math.round(box.width) + "x" + Math.round(box.height) + ".");
must(Math.abs(box.width - box.height) <= 2, "Make the avatar a square: the same width and height.");
const style = getComputedStyle(avatar);
const radius = style.borderRadius;
must(radius.indexOf("%") >= 0 && parseFloat(radius) >= 50, "Make the avatar a circle with border-radius: 50%.");
must(avatar.textContent.trim() === "AR", "Put the letters AR inside the avatar.");`,
      },
    ],
  },
  {
    id: "html-2-flex-nav",
    skill: "html-css",
    level: 2,
    kind: "htmlcss",
    fileName: "index.html",
    title: "Flexbox navigation",
    statement:
      "Style the navigation bar with flexbox. The four links sit in one row, have a gap of at least 12px between them, have no underline, and are at least 44px tall.",
    requirements: [
      "Keep the four links Home, Skills, Tests and About.",
      "Make nav.nav a flex row.",
      "Leave a gap of at least 12px between links.",
      "Remove the underline from every link.",
      "Make every link at least 44px tall.",
    ],
    examples: [
      { call: "Layout", result: "one flex row" },
      { call: "Link height", result: "44px or more" },
    ],
    starter: HTML_NAV_STARTER,
    starterCss: CSS_STARTER,
    tests: [
      {
        name: "uses a flex row",
        width: 900,
        check: `const nav = el("nav.nav");
must(nav.querySelectorAll("a").length >= 4, "Put the four links inside nav.nav.");
const style = getComputedStyle(nav);
must(style.display === "flex", "Use display: flex on .nav. It is " + style.display + ".");
must(style.flexDirection === "row", "Lay the links out in a row.");`,
      },
      {
        name: "keeps the links in one row",
        width: 900,
        check: `const links = Array.from(document.querySelectorAll("nav.nav a"));
must(links.length === 4, "Keep the four links. Found " + links.length + ".");
const labels = links.map(function (link) { return link.textContent.trim(); });
["Home", "Skills", "Tests", "About"].forEach(function (label) {
  must(labels.includes(label), "Keep the link text " + label + ".");
});
const boxes = links.map(function (link) { return link.getBoundingClientRect(); });
for (let i = 1; i < boxes.length; i += 1) {
  must(boxes[i].left >= boxes[i - 1].right - 1, "Links should sit in one row from left to right.");
  must(Math.abs((boxes[i].top + boxes[i].height / 2) - (boxes[0].top + boxes[0].height / 2)) <= 2, "All links should share the same vertical center.");
}`,
      },
      {
        name: "has a gap of at least 12px",
        width: 900,
        check: `const links = Array.from(document.querySelectorAll("nav.nav a"));
must(links.length === 4, "Keep the four links. Found " + links.length + ".");
let minGap = Infinity;
for (let i = 1; i < links.length; i += 1) {
  const prev = links[i - 1].getBoundingClientRect();
  const next = links[i].getBoundingClientRect();
  minGap = Math.min(minGap, next.left - prev.right);
}
must(minGap >= 12, "Leave a gap of at least 12px between links. The smallest gap is " + Math.round(minGap) + "px.");`,
      },
      {
        name: "removes the underline",
        width: 900,
        check: `Array.from(document.querySelectorAll("nav.nav a")).forEach(function (link) {
  const style = getComputedStyle(link);
  must(style.textDecorationLine === "none", "Remove the underline from " + link.textContent.trim() + ".");
});`,
      },
      {
        name: "makes every link at least 44px tall",
        width: 900,
        check: `Array.from(document.querySelectorAll("nav.nav a")).forEach(function (link) {
  const box = link.getBoundingClientRect();
  must(box.height >= 44, link.textContent.trim() + " should be at least 44px tall. It is " + Math.round(box.height) + "px.");
});`,
      },
    ],
  },
  {
    id: "html-3-responsive-grid",
    skill: "html-css",
    level: 3,
    kind: "htmlcss",
    fileName: "index.html",
    title: "Responsive card grid",
    statement:
      "Style the six cards with CSS grid. At 640px wide and wider, show 3 equal columns and 2 rows. Below 640px, show 1 column and 6 rows. Use a gap of at least 16px between cards.",
    requirements: [
      "Make .grid a grid with column and row gaps of at least 16px.",
      "At 640px and up: 3 equal columns, 2 rows.",
      "Below 640px: 1 column, 6 rows.",
      "At 400px wide there is no sideways scrolling.",
    ],
    examples: [
      { call: "At 1000px wide", result: "3 columns, 2 rows" },
      { call: "At 400px wide", result: "1 column, 6 rows" },
    ],
    starter: HTML_GRID_STARTER,
    starterCss: CSS_STARTER,
    tests: [
      {
        name: "uses grid with gaps of at least 16px",
        width: 1000,
        check: `const grid = el(".grid");
const style = getComputedStyle(grid);
must(style.display === "grid", "Use display: grid on .grid. It is " + style.display + ".");
const colGap = parseFloat(style.columnGap) || 0;
const rowGap = parseFloat(style.rowGap) || 0;
must(colGap >= 16 && rowGap >= 16, "Set a gap of at least 16px for columns and rows.");`,
      },
      {
        name: "shows 3 equal columns on wide screens",
        width: 1000,
        check: `const items = Array.from(document.querySelectorAll(".grid .item"));
must(items.length === 6, "Keep all 6 items inside .grid.");
const boxes = items.map(function (item) { return item.getBoundingClientRect(); });
const topRow = boxes.filter(function (box) { return Math.abs(box.top - boxes[0].top) <= 2; });
must(topRow.length === 3, "At 1000px wide, three items should sit on the first row. Found " + topRow.length + ".");
const widths = topRow.map(function (box) { return box.width; });
must(Math.max.apply(null, widths) - Math.min.apply(null, widths) <= 2, "Make the three columns equal in width.");
for (let i = 1; i < topRow.length; i += 1) {
  must(topRow[i].left > topRow[i - 1].left, "The three items should sit from left to right.");
}`,
      },
      {
        name: "shows 2 rows on wide screens",
        width: 1000,
        check: `const items = Array.from(document.querySelectorAll(".grid .item"));
must(items.length === 6, "Keep all 6 items inside .grid.");
const boxes = items.map(function (item) { return item.getBoundingClientRect(); });
const secondRow = boxes.filter(function (box) { return box.top > boxes[0].top + 20; });
must(secondRow.length === 3, "At 1000px wide, put three items on the second row. Found " + secondRow.length + ".");
must(secondRow.every(function (box) { return Math.abs(box.top - secondRow[0].top) <= 2; }), "Items on the second row should share the same top edge.");`,
      },
      {
        name: "shows 1 column on narrow screens",
        width: 400,
        check: `const items = Array.from(document.querySelectorAll(".grid .item"));
must(items.length === 6, "Keep all 6 items inside .grid.");
const boxes = items.map(function (item) { return item.getBoundingClientRect(); });
for (let i = 1; i < boxes.length; i += 1) {
  must(boxes[i].top > boxes[i - 1].top + 10, "At 400px wide, stack the 6 items in one column. Item " + (i + 1) + " should be below item " + i + ".");
  must(Math.abs(boxes[i].left - boxes[0].left) <= 2, "At 400px wide, all items should share the same left edge.");
}`,
      },
      {
        name: "does not scroll sideways at 400px",
        width: 400,
        check: `const overflow = document.documentElement.scrollWidth - window.innerWidth;
must(overflow <= 1, "At 400px wide the page scrolls sideways by " + Math.max(0, Math.round(overflow)) + "px. Remove the sideways overflow.");`,
      },
    ],
  },
  {
    id: "html-4-signup-form",
    skill: "html-css",
    level: 4,
    kind: "htmlcss",
    fileName: "index.html",
    title: "Accessible sign-up form",
    statement:
      "Build a sign-up form with an email field, a password field and a submit button. Every field needs a visible label linked with for and id. The email field must be type email and required. The password field must be type password, required, with a minimum length of 8. The button text is Create account. Make every field and the button at least 44px tall.",
    requirements: [
      "Use one form with an email field and a password field.",
      "Give every field a visible label with for and id, or wrap the field in a label.",
      "Email: type email, required.",
      "Password: type password, required, minlength 8.",
      "Add a submit button with the text Create account.",
      "Make fields and the button at least 44px tall.",
    ],
    examples: [
      { call: "Email field", result: 'type="email" and required' },
      { call: "Button text", result: "Create account" },
    ],
    starter: HTML_FORM_STARTER,
    starterCss: CSS_STARTER,
    tests: [
      {
        name: "has a required email field with a label",
        width: 900,
        check: `const form = el("form");
const email = form.querySelector('input[type="email"]');
must(email, 'Add an email input with type="email".');
must(email.required, "Make the email input required.");
const labels = email.labels ? Array.from(email.labels) : [];
must(labels.some(function (label) { return label.textContent.trim().length > 0; }), "Link a visible label with text to the email input. Use for and id, or wrap the input in a label.");`,
      },
      {
        name: "has a required password field with a label",
        width: 900,
        check: `const password = document.querySelector('form input[type="password"]');
must(password, 'Add a password input with type="password".');
must(password.required, "Make the password input required.");
must(password.minLength >= 8, 'Set minlength="8" on the password input. It is ' + password.minLength + ".");
const labels = password.labels ? Array.from(password.labels) : [];
must(labels.some(function (label) { return label.textContent.trim().length > 0; }), "Link a visible label with text to the password input.");`,
      },
      {
        name: "labels every field",
        width: 900,
        check: `const fields = Array.from(document.querySelectorAll("form input, form select, form textarea"));
must(fields.length >= 2, "Add at least two form fields.");
fields.forEach(function (field) {
  const labels = field.labels ? Array.from(field.labels) : [];
  const hasText = labels.some(function (label) { return label.textContent.trim().length > 0; });
  must(hasText, "Give every field a label with text. One field has no label.");
});`,
      },
      {
        name: "has a Create account submit button",
        width: 900,
        check: `const buttons = Array.from(document.querySelectorAll("form button, form input[type=submit]"));
must(buttons.length >= 1, "Add a submit button to the form.");
const labels = buttons.map(function (button) { return (button.textContent || button.value || "").trim(); });
must(labels.some(function (text) { return text === "Create account"; }), 'Give the submit button the text "Create account".');`,
      },
      {
        name: "makes fields and the button at least 44px tall",
        width: 900,
        check: `Array.from(document.querySelectorAll("form input, form select, form textarea")).forEach(function (field) {
  const box = field.getBoundingClientRect();
  must(box.height >= 44, "Make every field at least 44px tall. One field is " + Math.round(box.height) + "px.");
});
Array.from(document.querySelectorAll("form button, form input[type=submit]")).forEach(function (button) {
  const box = button.getBoundingClientRect();
  must(box.height >= 44, "Make the button at least 44px tall. It is " + Math.round(box.height) + "px.");
});`,
      },
    ],
  },
  {
    id: "html-5-responsive-dashboard",
    skill: "html-css",
    level: 5,
    kind: "htmlcss",
    fileName: "index.html",
    title: "Responsive dashboard",
    statement:
      "Style the dashboard. At 768px wide and wider, put the sidebar on the left at 200px to 260px wide, with the content on the right. Show the three stat cards in one equal row with gaps of at least 16px. Below 768px, stack the sidebar above the content, stack the stat cards in one column, and make sure the page does not scroll sideways at 390px.",
    requirements: [
      "At 768px and up: sidebar on the left, 200px to 260px wide, content on the right.",
      "At 768px and up: 3 equal stat cards in one row, gaps at least 16px.",
      "Below 768px: sidebar above content.",
      "Below 768px: stat cards in one column.",
      "At 390px wide there is no sideways scrolling.",
    ],
    examples: [
      { call: "At 1100px wide", result: "sidebar left, 3 cards in a row" },
      { call: "At 600px wide", result: "one column, cards stacked" },
    ],
    starter: HTML_DASHBOARD_STARTER,
    starterCss: CSS_STARTER,
    tests: [
      {
        name: "puts the sidebar on the left on wide screens",
        width: 1100,
        check: `const sidebar = el(".sidebar").getBoundingClientRect();
const content = el(".content").getBoundingClientRect();
must(sidebar.width >= 200 && sidebar.width <= 260, "At 1100px wide, make the sidebar 200px to 260px wide. It is " + Math.round(sidebar.width) + "px.");
must(sidebar.right <= content.left + 2, "At 1100px wide, put the sidebar on the left and the content on the right.");
must(Math.abs(sidebar.top - content.top) <= 4, "At 1100px wide, the sidebar and content should start at the same height.");`,
      },
      {
        name: "puts the 3 stat cards in one row on wide screens",
        width: 1100,
        check: `const stats = Array.from(document.querySelectorAll(".stats .stat"));
must(stats.length === 3, "Keep the 3 stat cards inside .stats.");
const boxes = stats.map(function (item) { return item.getBoundingClientRect(); });
must(boxes.every(function (box) { return Math.abs(box.top - boxes[0].top) <= 2; }), "At 1100px wide, put the 3 stat cards in one row.");
for (let i = 1; i < boxes.length; i += 1) {
  must(boxes[i].left >= boxes[i - 1].right + 15, "Leave a gap of at least 16px between stat cards.");
}
const widths = boxes.map(function (box) { return box.width; });
must(Math.max.apply(null, widths) - Math.min.apply(null, widths) <= 2, "Make the 3 stat cards equal in width.");
const heights = boxes.map(function (box) { return box.height; });
must(Math.max.apply(null, heights) - Math.min.apply(null, heights) <= 2, "Make the 3 stat cards equal in height.");`,
      },
      {
        name: "stacks the sidebar above the content on narrow screens",
        width: 600,
        check: `const sidebar = el(".sidebar").getBoundingClientRect();
const content = el(".content").getBoundingClientRect();
must(sidebar.top < content.top, "Below 768px, stack the sidebar above the content.");
must(sidebar.bottom <= content.top + 2, "Below 768px, the sidebar should sit fully above the content.");
must(Math.abs(sidebar.left - content.left) <= 2, "Below 768px, line up the sidebar and content on the left.");`,
      },
      {
        name: "stacks the stat cards in a column on narrow screens",
        width: 600,
        check: `const boxes = Array.from(document.querySelectorAll(".stats .stat")).map(function (item) { return item.getBoundingClientRect(); });
must(boxes.length === 3, "Keep the 3 stat cards inside .stats.");
for (let i = 1; i < boxes.length; i += 1) {
  must(boxes[i].top > boxes[i - 1].top + 10, "Below 768px, stack the 3 stat cards in one column.");
  must(Math.abs(boxes[i].left - boxes[0].left) <= 2, "Below 768px, all stat cards should share the same left edge.");
}`,
      },
      {
        name: "does not scroll sideways at 390px",
        width: 390,
        check: `const overflow = document.documentElement.scrollWidth - window.innerWidth;
must(overflow <= 1, "At 390px wide the page scrolls sideways by " + Math.max(0, Math.round(overflow)) + "px. Remove the sideways overflow.");`,
      },
    ],
  },
];

export function getProblem(skill: SkillId, level: number): Problem | undefined {
  return PROBLEMS.find((problem) => problem.skill === skill && problem.level === level);
}

// ── Solutions for the 25 built-in problems ───────────────────────────────────
// The Solution page shows these. New questions made by Crazy Doctor carry their
// own solution from the server.
const BUILTIN_SOLUTIONS: Record<
  string,
  { code: string; css?: string; steps: string[] }
> = {
  // JavaScript
  "js-1-sum-even": {
    code: `function sumEven(numbers) {
  let sum = 0;
  for (const number of numbers) {
    if (number % 2 === 0) sum += number;
  }
  return sum;
}
`,
    steps: [
      "Start a sum at 0.",
      "Go through every number in the array.",
      "A number is even when number % 2 === 0. Add only even numbers to the sum.",
      "Return the sum. An empty array or only odd numbers give 0.",
    ],
  },
  "js-2-group-by-role": {
    code: `function groupByRole(users) {
  const groups = {};
  for (const user of users) {
    if (!groups[user.role]) {
      groups[user.role] = [];
    }
    groups[user.role].push(user.name);
  }
  return groups;
}
`,
    steps: [
      "Make an empty object for the groups.",
      "For each user, start an empty array for their role if it does not exist yet.",
      "Push the user's name into that array.",
      "Return the object. Going through the users once keeps the name order.",
    ],
  },
  "js-3-make-counter": {
    code: `function makeCounter(start) {
  let count = start;
  return function () {
    count += 1;
    return count;
  };
}
`,
    steps: [
      "Keep the count in a local variable inside makeCounter.",
      "Return a function that adds 1 to that variable and returns it.",
      "The local variable lives on in the returned function, so every counter has its own count.",
    ],
  },
  "js-4-double-later": {
    code: `function doubleLater(numbers, delayMs) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(numbers.map((number) => number * 2));
    }, delayMs);
  });
}
`,
    steps: [
      "Return a new Promise.",
      "Inside it, use setTimeout to wait delayMs milliseconds.",
      "Use numbers.map to make a new array with every number doubled.",
      "Resolve the Promise with that new array. map leaves the input array as it was.",
    ],
  },
  "js-5-retry": {
    code: `async function retry(task, attempts) {
  let lastError;
  for (let tryNumber = 0; tryNumber < attempts; tryNumber += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}
`,
    steps: [
      "Loop at most attempts times.",
      "Call task() and await it inside a try block. On success, return the value at once.",
      "If the call fails, save the error and go on to the next try.",
      "After the loop, throw the last saved error.",
    ],
  },

  // DSA
  "dsa-1-find-index": {
    code: `function findIndex(numbers, target) {
  for (let i = 0; i < numbers.length; i += 1) {
    if (numbers[i] === target) return i;
  }
  return -1;
}
`,
    steps: [
      "Check the numbers from left to right with an index loop.",
      "Return the index of the first number that equals target.",
      "If the loop ends, return -1.",
    ],
  },
  "dsa-2-two-sum": {
    code: `function twoSum(numbers, target) {
  for (let i = 0; i < numbers.length; i += 1) {
    for (let j = i + 1; j < numbers.length; j += 1) {
      if (numbers[i] + numbers[j] === target) return [i, j];
    }
  }
  return [];
}
`,
    steps: [
      "Fix the first index i from left to right.",
      "For each i, check every second index j after it.",
      "Return [i, j] for the first pair that adds up to target.",
      "Return [] when no pair is found. A hash map makes it faster, but this order gives the required first pair.",
    ],
  },
  "dsa-3-binary-search": {
    code: `function binarySearch(sorted, target) {
  let low = 0;
  let high = sorted.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] === target) return mid;
    if (sorted[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
`,
    steps: [
      "Keep a window with low and high indices.",
      "Look at the middle item of the window.",
      "If it is too small, move low up. If it is too large, move high down.",
      "Stop when the window is empty. Return -1 when target never matched.",
    ],
  },
  "dsa-4-count-islands": {
    code: `function countIslands(grid) {
  const rows = grid.map((row) => row.split(""));
  let islands = 0;

  function sink(r, c) {
    if (r < 0 || r >= rows.length) return;
    if (c < 0 || c >= rows[r].length) return;
    if (rows[r][c] !== "1") return;
    rows[r][c] = "0";
    sink(r + 1, c);
    sink(r - 1, c);
    sink(r, c + 1);
    sink(r, c - 1);
  }

  for (let r = 0; r < rows.length; r += 1) {
    for (let c = 0; c < rows[r].length; c += 1) {
      if (rows[r][c] === "1") {
        islands += 1;
        sink(r, c);
      }
    }
  }
  return islands;
}
`,
    steps: [
      "Copy the grid into rows of single letters, so the input is not changed.",
      "Go through every cell. When you find land, count one island.",
      "Flood fill from that cell: mark it as water and visit up, down, left and right.",
      "Return the island count after checking every cell.",
    ],
  },
  "dsa-5-longest-increasing": {
    code: `function longestIncreasing(numbers) {
  const tails = [];
  for (const number of numbers) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (tails[mid] < number) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    tails[low] = number;
  }
  return tails.length;
}
`,
    steps: [
      "Keep an array tails. tails[k] is the smallest possible last number of an increasing subsequence of length k + 1.",
      "For each number, binary search for the first position where tails is not smaller than the number.",
      "Write the number there, or add it at the end when every value is smaller.",
      "tails stays sorted, and its length is the answer. This takes O(n log n).",
    ],
  },

  // Python
  "py-1-count-vowels": {
    code: `def count_vowels(text):
    total = 0
    for char in text.lower():
        if char in "aeiou":
            total += 1
    return total
`,
    steps: [
      "Start a counter at 0.",
      "Use text.lower() so upper and lower case letters look the same.",
      "Add 1 for every letter in \"aeiou\". The letter y is not in the list.",
      "Return the counter.",
    ],
  },
  "py-2-word-counts": {
    code: `def word_counts(words):
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    return counts
`,
    steps: [
      "Make an empty dict.",
      "For each word, read its count with counts.get(word, 0), add 1 and store it back.",
      "Return the dict. The input list is only read, never changed.",
    ],
  },
  "py-3-bank-account": {
    code: `class BankAccount:
    def __init__(self, balance=0):
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            raise ValueError("Not enough money")
        self.balance -= amount
`,
    steps: [
      "Store the starting balance on self.balance. The default is 0.",
      "deposit adds the amount to self.balance.",
      "withdraw checks the amount first. If it is more than the balance, raise ValueError before changing anything.",
      "Otherwise take the amount from self.balance.",
    ],
  },
  "py-4-running-total": {
    code: `def running_total(numbers):
    total = 0
    for number in numbers:
        total += number
        yield total
`,
    steps: [
      "Start a total at 0.",
      "For each number, add it to the total.",
      "Use yield to hand out the total after every number. A function with yield returns a generator.",
      "An empty list gives a generator that yields nothing.",
    ],
  },
  "py-5-count-calls": {
    code: `def count_calls(func):
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper
`,
    steps: [
      "Define a new function wrapper that takes any arguments.",
      "Give wrapper a calls attribute that starts at 0.",
      "On every call, add 1 to wrapper.calls, then call the original function with the same arguments.",
      "Return wrapper. Each decorated function gets its own wrapper and its own count.",
    ],
  },

  // SQL
  "sql-1-top-students": {
    code: `SELECT name, score
FROM students
WHERE score >= 80
ORDER BY score DESC, name ASC;
`,
    steps: [
      "Pick name and score from students.",
      "Keep only rows with score >= 80. The value 80 is included.",
      "Sort by score from high to low, then by name from A to Z.",
    ],
  },
  "sql-2-books-with-authors": {
    code: `SELECT books.title, authors.name
FROM books
JOIN authors ON authors.id = books.author_id
WHERE books.year >= 2015
ORDER BY books.year DESC, books.title ASC;
`,
    steps: [
      "Join books to authors on books.author_id = authors.id.",
      "Keep only books with year >= 2015.",
      "Return the title and the author name.",
      "Sort by year from newest to oldest, then by title from A to Z.",
    ],
  },
  "sql-3-big-spenders": {
    code: `SELECT customer, SUM(amount) AS total
FROM orders
GROUP BY customer
HAVING SUM(amount) > 100
ORDER BY total DESC, customer ASC;
`,
    steps: [
      "Group the orders by customer.",
      "SUM(amount) adds the orders of each customer.",
      "HAVING keeps only groups with a total more than 100. A total of exactly 100 stays out.",
      "Sort by total from high to low, then by customer from A to Z.",
    ],
  },
  "sql-4-team-rank": {
    code: `SELECT
  team,
  name,
  points,
  RANK() OVER (PARTITION BY team ORDER BY points DESC) AS rank
FROM scores
ORDER BY team ASC, points DESC, name ASC;
`,
    steps: [
      "RANK() OVER gives each row a rank inside its team. PARTITION BY team starts the count again for every team.",
      "ORDER BY points DESC inside OVER puts the highest points at rank 1.",
      "RANK gives equal points the same rank and skips the next number, so 1, 1, 3.",
      "The outer ORDER BY sets the row order for the result.",
    ],
  },
  "sql-5-longest-streak": {
    code: `WITH numbered AS (
  SELECT
    user,
    day,
    julianday(day) - ROW_NUMBER() OVER (PARTITION BY user ORDER BY day) AS grp
  FROM logins
),
streaks AS (
  SELECT user, COUNT(*) AS length
  FROM numbered
  GROUP BY user, grp
),
best AS (
  SELECT user, MAX(length) AS longest
  FROM streaks
  GROUP BY user
)
SELECT user, longest
FROM best
ORDER BY longest DESC, user ASC;
`,
    steps: [
      "Number each user's login days in date order with ROW_NUMBER().",
      "Subtract that row number from julianday(day). Consecutive days give the same value, because both the date and the row number grow by 1. This value is grp.",
      "Group by user and grp. Every group is one streak, and COUNT(*) is its length. Date maths handles month and year changes.",
      "Take MAX(length) for each user, then sort by longest from high to low and user A to Z.",
    ],
  },

  // HTML & CSS
  "html-1-profile-card": {
    code: `<main>
  <article class="card">
    <div class="avatar">AR</div>
    <h2>Ananya Rao</h2>
    <p>Frontend Developer</p>
  </article>
</main>
`,
    css: `.card {
  width: 320px;
  padding: 24px;
  border-radius: 16px;
  background: #1c1c1e;
  color: #ffffff;
  text-align: center;
  font-family: sans-serif;
}

.avatar {
  width: 64px;
  height: 64px;
  margin: 0 auto;
  border-radius: 50%;
  background: #ff8a3d;
  color: #1c0d02;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}
`,
    steps: [
      "Make one .card element. A width of 320px sits inside the 280px to 420px range.",
      "Give the card a border-radius of 16px and padding of 24px.",
      "Put an .avatar element inside with width and height 64px and border-radius: 50% to make a circle.",
      "Add the h2 name, the role text and the letters AR inside the avatar.",
    ],
  },
  "html-2-flex-nav": {
    code: `<nav class="nav">
  <a href="#">Home</a>
  <a href="#">Skills</a>
  <a href="#">Tests</a>
  <a href="#">About</a>
</nav>
`,
    css: `.nav {
  display: flex;
  flex-direction: row;
  gap: 12px;
}

.nav a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 10px;
  text-decoration: none;
}
`,
    steps: [
      "Give .nav display: flex and flex-direction: row, so the links sit in one line.",
      "Add gap: 12px for the space between links.",
      "On .nav a, remove the underline with text-decoration: none.",
      "Give every link min-height: 44px and inline-flex with centered items to make it a tall, even target.",
    ],
  },
  "html-3-responsive-grid": {
    code: `<section class="grid">
  <article class="item"><h3>Card 1</h3></article>
  <article class="item"><h3>Card 2</h3></article>
  <article class="item"><h3>Card 3</h3></article>
  <article class="item"><h3>Card 4</h3></article>
  <article class="item"><h3>Card 5</h3></article>
  <article class="item"><h3>Card 6</h3></article>
</section>
`,
    css: `.grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 640px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
`,
    steps: [
      "Make .grid a grid with gap: 16px and one column as the default for narrow screens.",
      "In a @media (min-width: 640px) block, set grid-template-columns: repeat(3, 1fr). The three columns are equal.",
      "Six items in three columns make two rows. Below 640px, six items in one column make six rows.",
      "The 1fr columns shrink to the screen, so there is no sideways scroll at 400px.",
    ],
  },
  "html-4-signup-form": {
    code: `<form class="signup">
  <h2>Create an account</h2>

  <label for="email">Email</label>
  <input id="email" name="email" type="email" required />

  <label for="password">Password</label>
  <input id="password" name="password" type="password" required minlength="8" />

  <button type="submit">Create account</button>
</form>
`,
    css: `.signup {
  max-width: 360px;
  font-family: sans-serif;
}

.signup label {
  display: block;
  margin-top: 16px;
  margin-bottom: 6px;
}

.signup input,
.signup button {
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  box-sizing: border-box;
}
`,
    steps: [
      "Give each input an id, and give its label a for that matches the id.",
      "Use type=\"email\" with required on the email field.",
      "Use type=\"password\" with required and minlength=\"8\" on the password field.",
      "Add a button with type submit and the text Create account.",
      "Set min-height: 44px on the fields and the button. box-sizing: border-box keeps the padding inside that height.",
    ],
  },
  "html-5-responsive-dashboard": {
    code: `<div class="dashboard">
  <aside class="sidebar">
    <h2>Skill Doctor</h2>
    <nav>
      <a href="#">Overview</a>
      <a href="#">Tests</a>
      <a href="#">Skills</a>
    </nav>
  </aside>
  <main class="content">
    <h1>Overview</h1>
    <section class="stats">
      <article class="stat"><p>Tests taken</p><strong>12</strong></article>
      <article class="stat"><p>Best level</p><strong>5</strong></article>
      <article class="stat"><p>Skills passed</p><strong>3</strong></article>
    </section>
  </main>
</div>
`,
    css: `* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

.dashboard {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  padding: 16px;
}

.stats {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 768px) {
  .dashboard {
    grid-template-columns: 220px 1fr;
    align-items: start;
  }

  .stats {
    grid-template-columns: repeat(3, 1fr);
  }
}
`,
    steps: [
      "Make .dashboard a one-column grid with a 16px gap. This is the stacked phone layout.",
      "Make .stats a one-column grid too, so the stat cards stack on narrow screens.",
      "At 768px and up, change .dashboard to 220px 1fr: the sidebar on the left at 220px, the content on the right.",
      "At 768px and up, set .stats to repeat(3, 1fr). Grid stretches the cards to the same height and 1fr shares the space, so gaps are at least 16px.",
      "Because every column is a flexible 1fr or a fixed 220px, nothing scrolls sideways at 390px.",
    ],
  },
};

for (const problem of PROBLEMS) {
  const entry = BUILTIN_SOLUTIONS[problem.id];
  if (!entry) continue;
  problem.solution = entry.code;
  problem.solutionCss = entry.css;
  problem.solutionSteps = entry.steps;
}
