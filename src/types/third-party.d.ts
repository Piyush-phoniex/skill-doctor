declare module "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs" {
  export interface PyPyProxy {
    [key: string]: unknown;
  }

  export interface PyGlobals {
    get(name: string): unknown;
    set(name: string, value: unknown): void;
  }

  export interface Pyodide {
    globals: PyGlobals;
    runPythonAsync(code: string, options?: { globals?: unknown }): Promise<unknown>;
  }

  export function loadPyodide(options?: { indexURL?: string }): Promise<Pyodide>;
}

declare module "sql.js/dist/sql-wasm-inline.js" {
  import type initSqlJs from "sql.js";
  const init: typeof initSqlJs;
  export default init;
}
