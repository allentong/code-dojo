import { marked } from "marked";
import {
  api,
  type ExerciseDetail,
  type ExerciseMeta,
  LANG_LABEL,
  LANGS,
  type LangId,
  type RunResult,
  SOLUTION_FILE,
  TESTS_FILE,
  type Toolchain,
} from "./api.ts";
import { type CodeEditor, createEditor, createViewer } from "./editor.ts";
import * as store from "./store.ts";

// ---------- tiny DOM helper ----------

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs | null, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === false) continue;
    if (typeof value === "function") el.addEventListener(name.replace(/^on/, ""), value);
    else if (value === true) el.setAttribute(name, "");
    else el.setAttribute(name, String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
}

function markdown(md: string): HTMLElement {
  const div = h("div", { class: "md" });
  div.innerHTML = marked.parse(md, { async: false }); // exercise prompts ship with the app
  return div;
}

function inlineMarkdown(md: string): HTMLElement {
  const span = h("span");
  span.innerHTML = marked.parseInline(md, { async: false });
  return span;
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const RUN_KEYS = isMac ? "⌘↵" : "Ctrl+Enter";

function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

function exerciseNumber(id: string): string {
  return id.split("-")[0] ?? "";
}

// ---------- app state ----------

let exercises: ExerciseMeta[] = [];
let toolchains: Toolchain[] = [];
const details = new Map<string, ExerciseDetail>();
const lastResults = new Map<string, RunResult>();
let current: { ex: ExerciseDetail; lang: LangId } | null = null;
let leftTab: "prompt" | "hints" | "tests" | "solution" = "prompt";
let editor: CodeEditor;
let running = false;
let lastActivity = 0;
let view: "exercise" | "progress" | "guide" = "exercise";

const toolchain = (lang: LangId) => toolchains.find((t) => t.id === lang);
const resultKey = (id: string, lang: LangId) => `${id}/${lang}`;

const STATUS_TEXT: Record<store.Status, string> = {
  new: "not started",
  started: "in progress",
  solved: "solved",
  assisted: "solved with the reference open",
};

// ---------- sidebar and top bar ----------

function renderSidebar(): void {
  const groups: Array<[string, string, ExerciseMeta[]]> = [
    ["Core", "Fundamentals, in every language", exercises.filter((e) => e.track === "core")],
    ["Patterns", "Interview patterns, in every language", exercises.filter((e) => e.track === "patterns")],
    ["Build", "Multi-part practical tasks", exercises.filter((e) => e.track === "build")],
    ["Idioms", "One language each", exercises.filter((e) => e.track === "idioms")],
  ];
  const side = byId("sidebar");
  side.replaceChildren(
    ...groups.map(([title, sub, list]) =>
      h(
        "section",
        { class: "side-group" },
        h("h2", null, title, h("small", null, sub)),
        h(
          "ul",
          null,
          list.map((ex) =>
            h(
              "li",
              null,
              h(
                "a",
                {
                  href: `#/ex/${ex.id}`,
                  class: `side-item${current?.ex.id === ex.id && view === "exercise" ? " active" : ""}`,
                },
                h("span", { class: "side-num" }, exerciseNumber(ex.id)),
                h(
                  "span",
                  { class: "side-main" },
                  h("span", { class: "side-title" }, ex.title),
                  h(
                    "span",
                    { class: "side-dots" },
                    ex.languages.map((lang) => {
                      const st = store.status(ex.id, lang);
                      return h("span", { class: `dot ${st}`, title: `${LANG_LABEL[lang]}: ${STATUS_TEXT[st]}` }, LANG_LABEL[lang][0]);
                    }),
                  ),
                ),
                h("span", { class: `diff d${ex.difficulty}`, title: `Difficulty ${ex.difficulty} of 3` }),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

function renderTopStats(): void {
  const parts = LANGS.map((lang) => {
    const available = exercises.filter((e) => e.languages.includes(lang));
    const solved = available.filter((e) => store.status(e.id, lang) === "solved").length;
    return h("span", { class: "top-stat", title: `${LANG_LABEL[lang]}: ${solved} of ${available.length} solved without help` }, h("b", null, LANG_LABEL[lang]), ` ${solved}/${available.length}`);
  });
  byId("top-stats").replaceChildren(...parts);
}

// ---------- exercise view ----------

function buildExerciseView(): void {
  const runBtn = h("button", { id: "run", class: "btn primary", title: `Compile and run the tests (${RUN_KEYS})`, onclick: () => void runTests() }, `Run tests  ${RUN_KEYS}`);
  const resetBtn = h("button", { id: "reset", class: "btn", title: "Replace your code with the starter", onclick: resetCode }, "Reset");
  const vimBtn = h(
    "button",
    {
      id: "vim",
      class: "btn toggle",
      title: "Vim keybindings. :w runs the tests.",
      "aria-pressed": String(store.vimMode()),
      onclick: () => {
        const on = !store.vimMode();
        store.setVimMode(on);
        vimBtn.setAttribute("aria-pressed", String(on));
        editor.setVim(on);
      },
    },
    "Vim",
  );
  byId("exercise-view").replaceChildren(
    h(
      "div",
      { class: "ex-head" },
      h("div", { class: "ex-titles" }, h("h1", { id: "ex-title" }), h("div", { id: "ex-meta", class: "ex-meta" })),
      h("div", { id: "lang-tabs", class: "lang-tabs", role: "tablist" }),
    ),
    h(
      "div",
      { class: "split" },
      h("section", { class: "pane left" }, h("div", { id: "left-tabs", class: "tabs", role: "tablist" }), h("div", { id: "left-body", class: "tab-body" })),
      h(
        "section",
        { class: "pane right" },
        h(
          "div",
          { class: "editor-bar" },
          h("span", { id: "file-name", class: "file" }),
          h("span", { id: "timer", class: "timer", title: "Active time: counts while the page is visible and you've typed or run in the last 90 seconds" }),
          h("span", { id: "runs", class: "runs" }),
          h("span", { class: "spacer" }),
          vimBtn,
          resetBtn,
          runBtn,
        ),
        h("div", { id: "editor", class: "editor-wrap" }),
        h("div", { id: "results", class: "results" }),
      ),
    ),
  );
  editor = createEditor(byId("editor"), {
    onChange: (text) => {
      if (current) store.update(current.ex.id, current.lang, (a) => (a.code = text));
    },
    onRun: () => void runTests(),
    onActivity: () => (lastActivity = Date.now()),
    vim: store.vimMode(),
  });
}

async function openExercise(id: string, requested?: LangId): Promise<void> {
  let ex = details.get(id);
  if (!ex) {
    ex = await api.exercise(id);
    details.set(id, ex);
  }
  const preferred = [requested, store.lastLang(), ...LANGS].find(
    (l): l is LangId => !!l && ex.languages.includes(l) && (l === requested || toolchain(l)?.available === true),
  );
  const lang = preferred ?? ex.languages[0];
  if (!lang) return;
  const changedExercise = current?.ex.id !== id;
  editorStale = false;
  if (current) store.flush();
  current = { ex, lang };
  if (changedExercise) leftTab = "prompt";
  store.setLastLang(lang);
  history.replaceState(null, "", `#/ex/${id}/${lang}`);

  const files = ex.files[lang];
  const a = store.attempt(id, lang);
  editor.setDoc(a.code ?? files?.starter ?? "", lang);
  renderExerciseHead();
  renderLeft();
  renderEditorBar();
  const last = lastResults.get(resultKey(id, lang));
  if (last) renderResults(last);
  else renderResultsPlaceholder();
  renderSidebar();
  document.title = `${ex.title} (${LANG_LABEL[lang]}) · Code Dojo`;
}

function renderExerciseHead(): void {
  if (!current) return;
  const { ex, lang } = current;
  byId("ex-title").replaceChildren(h("span", { class: "num" }, exerciseNumber(ex.id)), ex.title);
  byId("ex-meta").replaceChildren(
    h("span", { class: `diff d${ex.difficulty}` }),
    h("span", null, ["", "Warm-up", "Medium", "Hard"][ex.difficulty]),
    h("span", null, `~${ex.minutes} min`),
    ...ex.skills.map((s) => h("span", { class: "chip" }, s)),
  );
  byId("lang-tabs").replaceChildren(
    ...ex.languages.map((l) => {
      const st = store.status(ex.id, l);
      const tc = toolchain(l);
      const missing = tc && !tc.available;
      return h(
        "button",
        {
          class: `lang-tab${l === lang ? " active" : ""}${missing ? " missing" : ""}`,
          role: "tab",
          "aria-selected": l === lang ? "true" : "false",
          title: missing ? `${LANG_LABEL[l]} isn't installed here. ${tc.install}` : `${LANG_LABEL[l]}: ${STATUS_TEXT[st]}`,
          onclick: () => void openExercise(ex.id, l),
        },
        h("span", { class: `dot ${st}` }),
        LANG_LABEL[l],
      );
    }),
  );
}

function renderEditorBar(): void {
  if (!current) return;
  const { ex, lang } = current;
  const a = store.attempt(ex.id, lang);
  byId("file-name").textContent = SOLUTION_FILE[lang];
  byId("timer").textContent = `${clock(a.solvedInMs ?? a.activeMs)} / ~${ex.minutes}:00`;
  byId("timer").classList.toggle("over", (a.solvedInMs ?? a.activeMs) > ex.minutes * 60_000);
  byId("runs").textContent = `${a.runs} run${a.runs === 1 ? "" : "s"}`;
  const available = toolchain(lang)?.available ?? false;
  const run = byId<HTMLButtonElement>("run");
  run.disabled = running || !available;
  run.textContent = running ? "Running…" : `Run tests  ${RUN_KEYS}`;
}

// ---------- left pane: prompt, hints, tests, solution ----------

function allHints(): string[] {
  if (!current) return [];
  return [...current.ex.hints, ...(current.ex.files[current.lang]?.hints ?? [])];
}

function renderLeft(): void {
  if (!current) return;
  const { ex, lang } = current;
  const a = store.attempt(ex.id, lang);
  const hints = allHints();
  const tabs: Array<[typeof leftTab, string]> = [
    ["prompt", "Prompt"],
    ["hints", `Hints ${Math.min(a.hintsShown, hints.length)}/${hints.length}`],
    ["tests", "Tests"],
    ["solution", a.peeked ? "Solution" : "Solution 🔒"],
  ];
  byId("left-tabs").replaceChildren(
    ...tabs.map(([id, label]) =>
      h(
        "button",
        {
          class: `tab${leftTab === id ? " active" : ""}`,
          role: "tab",
          "aria-selected": leftTab === id ? "true" : "false",
          onclick: () => {
            leftTab = id;
            renderLeft();
          },
        },
        label,
      ),
    ),
  );
  const body = byId("left-body");
  body.replaceChildren();
  body.scrollTop = 0;
  if (leftTab === "prompt") renderPrompt(body);
  else if (leftTab === "hints") renderHints(body);
  else if (leftTab === "tests") renderTestsTab(body);
  else renderSolutionTab(body);
}

function renderPrompt(body: HTMLElement): void {
  if (!current) return;
  const { ex, lang } = current;
  body.append(
    markdown(ex.prompt),
    h(
      "p",
      { class: "muted small" },
      ex.starterMayPass
        ? `Your code compiles as ${SOLUTION_FILE[lang]}. The editor starts with the buggy code. Run it first and read which tests fail.`
        : `Your code compiles as ${SOLUTION_FILE[lang]}. The starter has the exact signatures the tests call. Run it once before you write anything. A red first run means the tests can see your code.`,
    ),
  );
}

function renderHints(body: HTMLElement): void {
  if (!current) return;
  const { ex, lang } = current;
  const a = store.attempt(ex.id, lang);
  const hints = allHints();
  const shown = Math.min(a.hintsShown, hints.length);
  body.append(
    h("p", { class: "muted" }, "Give it ten minutes before the first hint. Each hint gives away more than the last."),
    h(
      "ol",
      { class: "hints" },
      hints.slice(0, shown).map((text, i) => h("li", { class: i >= ex.hints.length ? "lang-hint" : "" }, inlineMarkdown(text))),
    ),
  );
  if (shown < hints.length) {
    body.append(
      h(
        "button",
        {
          class: "btn",
          onclick: () => {
            store.update(ex.id, lang, (x) => (x.hintsShown = shown + 1));
            renderLeft();
          },
        },
        `Show hint ${shown + 1} of ${hints.length}`,
      ),
    );
  } else if (hints.length) {
    body.append(h("p", { class: "muted small" }, "That's every hint."));
  }
}

function renderTestsTab(body: HTMLElement): void {
  if (!current) return;
  const { ex, lang } = current;
  body.append(
    h("p", { class: "muted small" }, `The tests your code runs against, compiled as ${TESTS_FILE[lang]}. Reading them is fair game.`),
  );
  const holder = h("div", { class: "viewer" });
  body.append(holder);
  createViewer(holder, ex.files[lang]?.tests ?? "", lang);
}

function renderSolutionTab(body: HTMLElement): void {
  if (!current) return;
  const { ex, lang } = current;
  const a = store.attempt(ex.id, lang);
  if (a.peeked) {
    const holder = h("div", { class: "viewer" });
    body.append(
      h(
        "p",
        { class: "muted small" },
        a.assisted
          ? "Reference solution. Once you've read it, close this tab and write your own version from memory."
          : "Reference solution. Find one thing it does more simply than yours, and one thing in yours you would defend.",
      ),
      holder,
    );
    api
      .solution(ex.id, lang)
      .then((code) => createViewer(holder, code, lang))
      .catch((e: unknown) => holder.append(h("p", { class: "error" }, String(e))));
    return;
  }
  const solved = !!a.solvedAt;
  const reveal = h(
    "button",
    {
      class: "btn",
      disabled: !solved && a.runs === 0,
      onclick: () => {
        if (!solved && !confirm("Open the reference solution? This exercise will count as solved with help in this language.")) return;
        store.update(ex.id, lang, (x) => {
          x.peeked = true;
          if (!x.solvedAt) x.assisted = true;
        });
        renderLeft();
        renderExerciseHead();
        renderSidebar();
      },
    },
    "Show the reference solution",
  );
  body.append(
    h(
      "div",
      { class: "locked" },
      h("p", null, solved ? "Solved. Open the reference to compare approaches." : "Locked until you've made an attempt."),
      !solved &&
        h(
          "p",
          { class: "muted small" },
          a.runs === 0
            ? "Run your code at least once first. Opening it before you pass marks this exercise as solved with help."
            : "Opening it before you pass marks this exercise as solved with help. Try the hints first.",
        ),
      reveal,
    ),
  );
}

// ---------- results ----------

// Matches "solution.ts(12,5)" (tsc), 'solution.py", line 12' (Python tracebacks)
// and "solution.rs:12:5" / "Solution.java:12" (everything else).
function locationPattern(lang: LangId): RegExp {
  const file = SOLUTION_FILE[lang].replace(".", "\\.");
  return new RegExp(`${file}(?:\\((\\d+),\\d+\\)|", line (\\d+)|:(\\d+)(?::\\d+)?)`, "g");
}

/** Text with solution-file locations turned into links that jump to the line. */
function withLinks(text: string, lang: LangId, lines?: number[]): Node[] {
  const out: Node[] = [];
  const re = locationPattern(lang);
  let last = 0;
  for (const m of text.matchAll(re)) {
    const line = Number(m[1] ?? m[2] ?? m[3]);
    lines?.push(line);
    out.push(document.createTextNode(text.slice(last, m.index)));
    out.push(h("a", { class: "loc", href: "#", title: `Jump to line ${line}`, onclick: (e) => (e.preventDefault(), editor.goToLine(line)) }, m[0]));
    last = (m.index ?? 0) + m[0].length;
  }
  out.push(document.createTextNode(text.slice(last)));
  return out;
}

function renderResultsPlaceholder(): void {
  if (!current) return;
  const tc = toolchain(current.lang);
  const box = byId("results");
  if (tc && !tc.available) {
    box.replaceChildren(
      h(
        "div",
        { class: "banner warn" },
        h("b", null, `${tc.label} isn't installed on this machine.`),
        ` ${tc.install} You can still read the prompt and write code; running needs the toolchain.`,
      ),
    );
    return;
  }
  box.replaceChildren(h("p", { class: "muted" }, `Press Run tests (${RUN_KEYS}) to compile and test your code.`));
}

function renderResults(r: RunResult, firstSolve?: { ms: number; runs: number }): void {
  if (!current) return;
  const lang = current.lang;
  const box = byId("results");
  const errorLines: number[] = [];
  const passed = r.tests.filter((t) => t.status === "pass").length;
  const nodes: Node[] = [];

  const bannerText: Record<typeof r.status, [string, string]> = {
    passed: ["ok", `All ${r.planned} tests pass.`],
    failed: ["bad", `${passed} of ${r.planned} tests pass.`],
    "compile-error": ["bad", "Doesn't compile."],
    crashed: ["bad", `The program crashed after ${r.tests.length} of ${r.planned} tests.`],
    timeout: ["bad", "Stopped at the time limit."],
    unavailable: ["warn", r.note ?? "This language isn't available."],
  };
  const [kind, text] = bannerText[r.status];
  nodes.push(
    h(
      "div",
      { class: `banner ${kind}` },
      h("b", null, text),
      firstSolve && ` Solved in ${clock(firstSolve.ms)} after ${firstSolve.runs} run${firstSolve.runs === 1 ? "" : "s"}. Open the Solution tab to compare.`,
      r.status !== "unavailable" && r.status !== "compile-error" && h("span", { class: "muted small" }, ` compile ${r.compile?.ms ?? 0} ms, run ${r.runMs} ms`),
    ),
  );

  if (r.compile && (!r.compile.ok || r.compile.output.trim())) {
    const pre = h("pre", { class: "out" }, ...withLinks(r.compile.output, lang, errorLines));
    nodes.push(
      r.compile.ok
        ? h("details", { class: "block" }, h("summary", null, "Compiler warnings"), pre)
        : h("div", { class: "block" }, h("h3", null, "Compiler output"), pre),
    );
  }

  if (r.tests.length) {
    nodes.push(
      h(
        "ul",
        { class: "test-list" },
        r.tests.map((t) =>
          h(
            "li",
            { class: t.status },
            h("span", { class: "mark" }, t.status === "pass" ? "✓" : "✗"),
            h(
              "div",
              { class: "test-body" },
              h("div", { class: "test-name" }, t.name),
              t.message && h("pre", { class: "msg" }, ...withLinks(t.message, lang, errorLines)),
              t.output && h("details", null, h("summary", null, "printed output"), h("pre", { class: "out" }, t.output)),
            ),
          ),
        ),
      ),
    );
    const notRun = r.planned - r.tests.length;
    if (notRun > 0) nodes.push(h("p", { class: "muted small" }, `${notRun} test${notRun === 1 ? "" : "s"} did not run.`));
  }

  if (r.stdout.trim()) nodes.push(h("details", { class: "block", open: true }, h("summary", null, "Printed outside tests"), h("pre", { class: "out" }, r.stdout)));
  if (r.stderr.trim()) {
    nodes.push(
      h(
        "details",
        { class: "block", open: r.status === "crashed" || r.status === "timeout" },
        h("summary", null, "stderr"),
        h("pre", { class: "out" }, ...withLinks(r.stderr, lang, errorLines)),
      ),
    );
  }
  if (r.note && r.status !== "unavailable") nodes.push(h("p", { class: "muted small" }, r.note));
  box.replaceChildren(...nodes);
  box.scrollTop = 0;
  editor.markLines(errorLines);
}

async function runTests(): Promise<void> {
  if (!current || running || view !== "exercise") return;
  const { ex, lang } = current;
  if (!toolchain(lang)?.available) {
    renderResultsPlaceholder();
    return;
  }
  running = true;
  lastActivity = Date.now();
  const code = editor.getDoc();
  store.update(ex.id, lang, (a) => {
    a.code = code;
    a.runs += 1;
    a.firstRunAt ??= Date.now();
  });
  renderEditorBar();
  byId("results").replaceChildren(h("p", { class: "muted pulse" }, "Compiling and running…"));
  try {
    const r = await api.run(ex.id, lang, code);
    lastResults.set(resultKey(ex.id, lang), r);
    const passedCount = r.tests.filter((t) => t.status === "pass").length;
    let firstSolve: { ms: number; runs: number } | undefined;
    store.update(ex.id, lang, (a) => {
      a.lastPassed = passedCount;
      a.lastTotal = r.planned;
      if (r.status === "passed" && !a.solvedAt) {
        a.solvedAt = Date.now();
        a.solvedInMs = a.activeMs;
        a.solvedInRuns = a.runs;
        firstSolve = { ms: a.activeMs, runs: a.runs };
      }
    });
    if (current?.ex.id === ex.id && current.lang === lang) renderResults(r, firstSolve);
  } catch (e) {
    if (current?.ex.id === ex.id && current.lang === lang) {
      byId("results").replaceChildren(h("div", { class: "banner bad" }, h("b", null, "Couldn't reach the server. "), String(e)));
    }
  } finally {
    running = false;
    renderEditorBar();
    renderExerciseHead();
    renderSidebar();
    renderTopStats();
    if (leftTab === "solution") renderLeft();
  }
}

function resetCode(): void {
  if (!current) return;
  const { ex, lang } = current;
  if (!confirm("Replace your code with the starter? Your current code will be lost.")) return;
  store.update(ex.id, lang, (a) => delete a.code);
  editor.setDoc(ex.files[lang]?.starter ?? "", lang);
  editor.markLines([]);
}

// ---------- progress view ----------

function renderProgress(): void {
  const attempts = store.allAttempts();
  const all = Object.values(attempts);
  const totalMs = all.reduce((sum, a) => sum + a.activeMs, 0);
  const solved = all.filter((a) => a.solvedAt && !a.assisted).length;
  const assisted = all.filter((a) => a.solvedAt && a.assisted).length;
  const pairs = exercises.reduce((n, e) => n + e.languages.length, 0);
  const runs = all.reduce((n, a) => n + a.runs, 0);

  const cell = (ex: ExerciseMeta, lang: LangId) => {
    if (!ex.languages.includes(lang)) return h("td", { class: "na" }, "");
    const st = store.status(ex.id, lang);
    const a = store.peekAttempt(ex.id, lang);
    const time = a ? clock(a.solvedInMs ?? a.activeMs) : "";
    return h(
      "td",
      { class: `cell ${st}` },
      h(
        "a",
        { href: `#/ex/${ex.id}/${lang}`, title: `${LANG_LABEL[lang]}: ${STATUS_TEXT[st]}` },
        h("span", { class: `dot ${st}` }),
        st === "new" ? "" : h("span", { class: "cell-info" }, time, a ? ` · ${a.solvedInRuns ?? a.runs}r` : ""),
      ),
    );
  };

  const fileInput = h("input", {
    type: "file",
    accept: "application/json",
    class: "hidden",
    onchange: async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        store.importJson(await file.text());
        progressReplaced();
        renderProgress();
        renderSidebar();
        renderTopStats();
      } catch (err) {
        alert(String(err));
      }
    },
  });

  byId("progress-view").replaceChildren(
    h("h1", null, "Progress"),
    h(
      "div",
      { class: "cards" },
      h("div", { class: "card" }, h("b", null, `${solved}`), h("span", null, `solved without help (of ${pairs})`)),
      h("div", { class: "card" }, h("b", null, `${assisted}`), h("span", null, "solved after opening the reference")),
      h("div", { class: "card" }, h("b", null, clock(totalMs)), h("span", null, "active practice time")),
      h("div", { class: "card" }, h("b", null, `${runs}`), h("span", null, "test runs")),
    ),
    h(
      "table",
      { class: "matrix" },
      h("thead", null, h("tr", null, h("th", null, "Exercise"), LANGS.map((l) => h("th", null, LANG_LABEL[l])))),
      h(
        "tbody",
        null,
        exercises.map((ex) =>
          h("tr", null, h("th", null, h("a", { href: `#/ex/${ex.id}` }, `${exerciseNumber(ex.id)} ${ex.title}`)), LANGS.map((l) => cell(ex, l))),
        ),
      ),
      h(
        "tfoot",
        null,
        h(
          "tr",
          null,
          h("th", null, "Solved without help"),
          LANGS.map((l) => {
            const avail = exercises.filter((e) => e.languages.includes(l));
            return h("td", null, `${avail.filter((e) => store.status(e.id, l) === "solved").length} / ${avail.length}`);
          }),
        ),
      ),
    ),
    h(
      "p",
      { class: "legend muted small" },
      h("span", { class: "dot solved" }),
      " solved  ",
      h("span", { class: "dot assisted" }),
      " solved with the reference open  ",
      h("span", { class: "dot started" }),
      " in progress. Times are active time to first pass; r = runs.",
    ),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        {
          class: "btn",
          onclick: () => {
            const blob = new Blob([store.exportJson()], { type: "application/json" });
            const a = h("a", { href: URL.createObjectURL(blob), download: `code-dojo-progress-${new Date().toISOString().slice(0, 10)}.json` });
            a.click();
            // Revoking right away can cancel the download in some browsers.
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          },
        },
        "Export progress",
      ),
      h("button", { class: "btn", onclick: () => fileInput.click() }, "Import progress"),
      fileInput,
      h(
        "button",
        {
          class: "btn danger",
          onclick: () => {
            if (!confirm("Delete all progress and saved code? This can't be undone.")) return;
            store.resetAll();
            progressReplaced();
            renderProgress();
            renderSidebar();
            renderTopStats();
          },
        },
        "Reset all progress",
      ),
    ),
    h("p", { class: "muted small" }, "Progress and your code are saved in this browser's local storage. Export to move them to another browser."),
  );
}

// ---------- guide view ----------

function renderGuide(): void {
  const rows = toolchains.map((t) =>
    h("tr", null, h("td", null, t.label), h("td", { class: t.available ? "ok" : "bad" }, t.available ? t.version : "not installed"), h("td", { class: "muted" }, t.available ? "" : t.install)),
  );
  byId("guide-view").replaceChildren(
    markdown(`# How to practise

This is practice for writing working code from a blank editor, the way you do in an interview. Keep the design in your head and type it out yourself. The editor highlights syntax and matches brackets. It has no autocomplete, no snippets and no AI.

## The loop

1. **Read the prompt, then plan for a minute before typing.** Say out loud which data structure you'll use and the two edge cases most likely to break it.
2. **Write the code in one go.** Don't run it after every line. Aim for a first attempt that compiles.
3. **Run.** Read the whole compiler error before you look at your code. Interviewers notice when you can read an error and go straight to the fix.
4. **Timebox.** Each exercise shows a target time. Give it ten minutes before the first hint. The Solution tab unlocks after your first run; opening it before you pass marks the exercise *solved with help*.
5. **After you pass, open the reference.** Note one thing it does better, or one thing you'd defend in yours.
6. **Rotate languages.** Redo yesterday's exercise in another language. The problem is already familiar, so all the effort goes into the language.

## The tracks

- **Core** (01 to 08): fundamentals. Warm up here in each new language.
- **Patterns** (09 to 20): two pointers, sliding window, monotonic stack, prefix sums, trees, tries, heaps, BFS, Dijkstra, backtracking and dynamic programming, the patterns most coding rounds draw on. Each one is set in a real task, like a rate limiter or a courier route.
- **Build** (21 to 25): longer tasks in levels, like the practical rounds many companies now run. You build an in-memory database, a payments ledger, a profiler and a chat history API. Finish one level before you read the next. Exercise 25 starts from generated code that looks right and isn't. Find the bugs from the failing tests.
- **Idioms** (26 to 31): one language's signature feature each: TypeScript generics, Rust lifetimes, Go concurrency, Haskell parser combinators, Java streams, Python generators.

## A four-week plan

| Week | Do |
|---|---|
| 1 | Core 01 to 08 in your strongest language, then again in the language you'll interview in |
| 2 | Patterns 09 to 14, one language a day, against the clock |
| 3 | Patterns 15 to 20, then Build 25 (the bug hunt) |
| 4 | Build 21 to 24, one per day in a different language, plus one Idioms exercise a day |

Build exercises take 45 to 60 minutes. Do them in one sitting, out loud, as if someone were watching.

## Keyboard

| Keys | Action |
|---|---|
| ${RUN_KEYS} | Run tests |
| Tab / Shift+Tab | Indent / outdent |
| ${isMac ? "⌘" : "Ctrl"}+F | Search in the editor |
| ${isMac ? "⌘" : "Ctrl"}+Z / ${isMac ? "⌘⇧Z" : "Ctrl+Y"} | Undo / redo |
| *Vim* button | Vim keybindings on or off. In Vim mode \`:w\` runs the tests. |

Click a \`solution.x:12\` reference in compiler output to jump to that line.

## Toolchains on this machine`),
    h("table", { class: "plain" }, h("tbody", null, rows)),
    h(
      "button",
      {
        class: "btn",
        onclick: async () => {
          toolchains = await api.toolchains(true);
          renderGuide();
        },
      },
      "Check again",
    ),
  );
}

// ---------- routing and timers ----------

function showView(next: typeof view): void {
  view = next;
  for (const v of ["exercise", "progress", "guide"] as const) byId(`${v}-view`).hidden = v !== next;
  for (const a of document.querySelectorAll<HTMLAnchorElement>("[data-nav]")) a.classList.toggle("active", a.dataset.nav === next);
}

// After a reset or import the open editor holds code the store no longer has.
// Reopen the exercise from the store next time it's shown, instead of letting a keystroke save the old code back.
let editorStale = false;

function progressReplaced(): void {
  lastResults.clear();
  editorStale = true;
}

async function route(): Promise<void> {
  const [, kind, id, lang] = location.hash.split("/");
  if (kind === "progress") {
    showView("progress");
    renderProgress();
    renderSidebar();
    document.title = "Progress · Code Dojo";
    return;
  }
  if (kind === "guide") {
    showView("guide");
    renderGuide();
    renderSidebar();
    document.title = "How to practise · Code Dojo";
    return;
  }
  showView("exercise");
  const target = exercises.find((e) => e.id === id) ?? (current ? current.ex : exercises[0]);
  if (!target) return;
  const wanted = LANGS.find((l) => l === lang);
  if (current && !editorStale && current.ex.id === target.id && (!wanted || wanted === current.lang)) {
    history.replaceState(null, "", `#/ex/${current.ex.id}/${current.lang}`);
    renderSidebar();
    return;
  }
  await openExercise(target.id, wanted);
}

function tick(): void {
  if (!current || view !== "exercise" || document.visibilityState !== "visible") return;
  if (Date.now() - lastActivity > 90_000) return;
  const a = store.attempt(current.ex.id, current.lang);
  if (a.solvedAt) return;
  store.update(current.ex.id, current.lang, (x) => (x.activeMs += 1000));
  renderEditorBar();
}

async function main(): Promise<void> {
  [exercises, toolchains] = await Promise.all([api.exercises(), api.toolchains()]);
  buildExerciseView();
  renderTopStats();
  window.addEventListener("hashchange", () => void route());
  window.addEventListener("beforeunload", store.flush);
  store.onOtherTabChange(() => {
    const on = store.vimMode();
    byId("vim").setAttribute("aria-pressed", String(on));
    editor.setVim(on, false);
    renderTopStats();
    renderSidebar();
  });
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && view === "exercise") {
      e.preventDefault();
      void runTests();
    }
  });
  document.addEventListener("pointerdown", () => (lastActivity = Date.now()));
  window.setInterval(tick, 1000);
  await route();
}

main().catch((e: unknown) => {
  document.body.replaceChildren(h("pre", { class: "fatal" }, `Code Dojo failed to start:\n${String(e)}`));
});
