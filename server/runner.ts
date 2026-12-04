import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getTests } from "./exercises.ts";
import { detectToolchains, LANGUAGES, type LangId } from "./languages.ts";
import { runProcess, Semaphore } from "./process.ts";

const HARNESS_DIR = path.resolve(import.meta.dirname, "..", "harness");
const COMPILE_TIMEOUT_MS = Number(process.env.COMPILE_TIMEOUT_MS ?? 90_000);
const RUN_TIMEOUT_MS = Number(process.env.RUN_TIMEOUT_MS ?? 10_000);
const slots = new Semaphore(Number(process.env.MAX_PARALLEL ?? 2));

export type RunStatus = "passed" | "failed" | "compile-error" | "crashed" | "timeout" | "unavailable";

export interface TestResult {
  name: string;
  status: "pass" | "fail";
  message?: string;
  output?: string;
}

export interface RunResult {
  status: RunStatus;
  compile: { ok: boolean; output: string; ms: number } | null;
  tests: TestResult[];
  planned: number;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
  runMs: number;
  note?: string;
}

const MARK = "@@DOJO\t";

function unescape(s: string): string {
  return s.replace(/\\([\\tnr])/g, (_, c: string) => ({ "\\": "\\", t: "\t", n: "\n", r: "\r" })[c] ?? c);
}

export function parseProtocol(stdout: string) {
  const tests: TestResult[] = [];
  const loose: string[] = [];
  let planned = 0;
  let done = false;
  let current: { name: string; output: string[] } | null = null;
  const lines = stdout.split("\n");
  if (lines.at(-1) === "") lines.pop();
  for (let line of lines) {
    // Output printed without a trailing newline puts the next marker mid-line: split it off.
    const at = line.indexOf(MARK);
    if (at > 0) {
      (current ? current.output : loose).push(line.slice(0, at));
      line = line.slice(at);
    }
    if (at < 0) {
      (current ? current.output : loose).push(line);
      continue;
    }
    const [kind, name = "", message = ""] = line.slice(MARK.length).split("\t").map(unescape);
    const output = current?.output.join("\n") || undefined;
    switch (kind) {
      case "PLAN":
        planned = Number(name) || 0;
        break;
      case "START":
        current = { name, output: [] };
        break;
      case "PASS":
        tests.push({ name, status: "pass", output });
        current = null;
        break;
      case "FAIL":
        tests.push({ name, status: "fail", message, output });
        current = null;
        break;
      case "DONE":
        done = true;
        break;
    }
  }
  return { tests, planned, done, loose: loose.join("\n"), unfinished: current };
}

function compileOutput(stdout: string, stderr: string, workDir: string): string {
  // Strip the temp-dir prefix so paths read as solution.rs:3:5, not /tmp/code-dojo-x/solution.rs.
  return `${stdout}${stdout && stderr ? "\n" : ""}${stderr}`.split(workDir + path.sep).join("").trim();
}

export async function runSubmission(exerciseId: string, langId: LangId, code: string): Promise<RunResult> {
  const lang = LANGUAGES[langId];
  const empty: RunResult = {
    status: "unavailable",
    compile: null,
    tests: [],
    planned: 0,
    stdout: "",
    stderr: "",
    exitCode: null,
    signal: null,
    runMs: 0,
  };
  const toolchain = (await detectToolchains()).find((t) => t.id === langId);
  if (!toolchain?.available) {
    return { ...empty, note: `${lang.label} is not installed here. ${lang.install}` };
  }
  const tests = await getTests(exerciseId, langId);
  if (tests === null) {
    return { ...empty, note: `This exercise has no ${lang.label} version.` };
  }

  return slots.use(async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "code-dojo-"));
    try {
      await writeFile(path.join(dir, lang.solutionFile), code);
      await writeFile(path.join(dir, lang.testsFile), tests);
      for (const f of lang.harnessFiles) await copyFile(path.join(HARNESS_DIR, langId, f), path.join(dir, f));
      for (const [name, body] of Object.entries(lang.extraFiles)) await writeFile(path.join(dir, name), body);

      const c = await runProcess(lang.compile.cmd, lang.compile.args, {
        cwd: dir,
        env: lang.compile.env,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      const compile = { ok: c.code === 0 && !c.timedOut, output: compileOutput(c.stdout, c.stderr, dir), ms: c.ms };
      if (c.timedOut) compile.output += `\n(compiler stopped after ${COMPILE_TIMEOUT_MS / 1000}s)`;
      if (!compile.ok) return { ...empty, status: "compile-error", compile };

      const r = await runProcess(lang.run.cmd, lang.run.args, { cwd: dir, timeoutMs: RUN_TIMEOUT_MS, keepMarker: MARK });
      const parsed = parseProtocol(r.stdout);
      const result: RunResult = {
        status: "failed",
        compile,
        tests: parsed.tests,
        planned: parsed.planned,
        stdout: parsed.loose,
        stderr: r.stderr.split(dir + path.sep).join(""),
        exitCode: r.code,
        signal: r.signal,
        runMs: r.ms,
      };
      if (parsed.unfinished) {
        const why = r.timedOut ? `stopped after ${RUN_TIMEOUT_MS / 1000}s (infinite loop or too slow?)` : "the program crashed during this test";
        result.tests.push({
          name: parsed.unfinished.name,
          status: "fail",
          message: why,
          output: parsed.unfinished.output.join("\n") || undefined,
        });
      }
      const allPassed =
        parsed.planned > 0 && result.tests.length === parsed.planned && result.tests.every((t) => t.status === "pass");
      if (r.timedOut) result.status = "timeout";
      else if (!parsed.done || r.code !== 0) result.status = "crashed";
      else result.status = allPassed ? "passed" : "failed";
      if (r.truncated) result.note = "Output was too long and has been cut.";
      return result;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}
