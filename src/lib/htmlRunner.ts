import type { CheckOutcome, CheckResult, TestCase } from "@/lib/problems";

const PREVIEW_SOURCE = "skilldoctor-preview";

function buildDoc(html: string, css: string, check: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${css}</style>
</head>
<body>
${html}
<script>
(function () {
  function must(condition, message) {
    if (!condition) throw new Error(message);
  }
  function el(selector) {
    var node = document.querySelector(selector);
    if (!node) throw new Error("No element matches " + selector + ".");
    return node;
  }
  function done(pass, error) {
    parent.postMessage({ source: "${PREVIEW_SOURCE}", pass: pass, error: error || "" }, "*");
  }
  window.addEventListener("load", function () {
    setTimeout(function () {
      try {
        ${check}
        done(true);
      } catch (error) {
        done(false, error && error.message ? error.message : String(error));
      }
    }, 0);
  });
})();
</script>
</body>
</html>`;
}

function runOne(html: string, css: string, test: TestCase): Promise<CheckResult> {
  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    // No allow-same-origin: the learner's page runs in its own origin and
    // cannot touch this site, its data or its signed-in session.
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.setAttribute("tabindex", "-1");
    iframe.style.cssText =
      "position:fixed;left:-10000px;top:0;border:0;pointer-events:none;height:900px;";
    iframe.style.width = `${test.width ?? 900}px`;

    let done = false;
    let timer = 0;

    const finish = (result: CheckResult) => {
      if (done) return;
      done = true;
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      iframe.remove();
      resolve(result);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as { source?: string; pass?: boolean; error?: string } | null;
      if (!data || data.source !== PREVIEW_SOURCE) return;
      const passed = data.pass === true;
      finish({
        name: test.name,
        pass: passed,
        expected: "a page that meets the requirement",
        got: passed ? "meets it" : "does not meet it",
        error: passed ? undefined : data.error || "The check failed.",
      });
    };

    window.addEventListener("message", onMessage);
    timer = window.setTimeout(() => {
      finish({
        name: test.name,
        pass: false,
        expected: "a page that meets the requirement",
        error: "The preview did not load in time.",
      });
    }, 3000);

    iframe.srcdoc = buildDoc(html, css, test.check ?? "");
    document.body.appendChild(iframe);
  });
}

/** Renders the HTML and CSS in sandboxed frames and runs each check. */
export async function runHtmlCss(
  html: string,
  css: string,
  tests: TestCase[],
): Promise<CheckOutcome> {
  const results: CheckResult[] = [];
  for (const test of tests) {
    results.push(await runOne(html, css, test));
  }
  return { ok: true, results };
}
