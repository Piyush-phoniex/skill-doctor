export type SkillId = "python" | "javascript" | "html-css" | "dsa" | "sql";

export interface Skill {
  id: SkillId;
  name: string;
  mark: string;
  /** Main accent colour of the lit panel and the card mark. */
  accent: string;
  /** Second hue of the lit panel. */
  accent2: string;
  summary: string;
  /** The five problem themes, from Level 1 to Level 5. */
  ladder: string;
  /** Real code shown in the tile's fragment. Lines stay under 34 characters. */
  snippet: { file: string; lines: string[] };
}

export const LEVEL_LABELS = ["Novice", "Learner", "Intermediate", "Proficient", "Expert"];

/** Minutes allowed per level, from Level 1 to Level 5. */
export const LEVEL_MINUTES = [10, 15, 25, 35, 50];

export const SKILLS: Skill[] = [
  {
    id: "python",
    name: "Python",
    mark: "Py",
    accent: "#4f8ef7",
    accent2: "#ffd75e",
    summary: "Write real Python: conditions, data, classes and generators.",
    ladder:
      "Loops & conditions · Lists & dicts · Classes & errors · Generators & decorators · Task scheduler",
    snippet: {
      file: "levels.py",
      lines: [
        'scores = {"python": 4, "sql": 1}',
        "top = max(scores.values())",
        'print("Best level:", top)',
      ],
    },
  },
  {
    id: "javascript",
    name: "JavaScript",
    mark: "JS",
    accent: "#f2c40f",
    accent2: "#ff8a3d",
    summary: "Functions, objects, closures, async code and a small task queue.",
    ladder:
      "Functions & arrays · Objects & array methods · Closures & debounce · Promises & async · Async queue with retries",
    snippet: {
      file: "scores.js",
      lines: [
        "const levels = [1, 2, 3, 4, 5];",
        "const done = levels.filter(ok);",
        "console.log(done.length);",
      ],
    },
  },
  {
    id: "html-css",
    name: "HTML & CSS",
    mark: "</>",
    accent: "#ff7a59",
    accent2: "#ffb86b",
    summary: "Build clean layouts by hand, with no libraries and no shortcuts.",
    ladder:
      "Profile card · Flexbox nav · Responsive grid · Accessible form · Responsive dashboard",
    snippet: {
      file: "card.html",
      lines: [
        '<article class="card">',
        "  <h2>Level 5</h2>",
        "  <p>Proficient</p>",
        "</article>",
      ],
    },
  },
  {
    id: "dsa",
    name: "DSA",
    mark: "DSA",
    accent: "#2ec4a6",
    accent2: "#7ce8c4",
    summary: "Solve data structure and algorithm problems. In JavaScript for v1.",
    ladder: "Array search · Hash maps & stacks · Binary search & trees · Graphs · Hard DP or graph",
    snippet: {
      file: "search.js",
      lines: [
        "function find(arr, target) {",
        "  let lo = 0, hi = arr.length;",
        "  while (lo < hi) {",
      ],
    },
  },
  {
    id: "sql",
    name: "SQL",
    mark: "SQL",
    accent: "#22b8cf",
    accent2: "#67e8f9",
    summary: "Query a real practice database, from simple filters to streaks.",
    ladder: "Select & filter · Joins · Group by & subqueries · Window functions · Login streaks",
    snippet: {
      file: "results.sql",
      lines: ["SELECT skill, MAX(level)", "FROM results", "GROUP BY skill"],
    },
  },
];
