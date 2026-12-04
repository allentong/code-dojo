// Checks every exercise in every installed language:
//   - the reference solution compiles and passes every test
//   - the starter compiles, runs, and passes no test (it is not a solution)
// Usage: npm run selftest [-- --lang rust] [-- --exercise 01-brackets]
import { readFile } from "node:fs/promises";
import path from "node:path";
import { EXERCISES_DIR, getExercise, getSolution, listExercises } from "../server/exercises.ts";
import { detectToolchains, LANGUAGES, type LangId } from "../server/languages.ts";
import { runSubmission, type RunResult } from "../server/runner.ts";

const args = process.argv.slice(2);
const pick = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const onlyLang = pick("--lang");
const onlyExercise = pick("--exercise");

const toolchains = await detectToolchains();
const available = new Set(toolchains.filter((t) => t.available).map((t) => t.id));
for (const t of toolchains) {
  console.log(`${t.label.padEnd(11)} ${t.available ? t.version : "not installed (skipped)"}`);
}
console.log();

function summary(r: RunResult): string {
  const passed = r.tests.filter((t) => t.status === "pass").length;
  return `${r.status} ${passed}/${r.planned}`;
}

function details(r: RunResult): string {
  const lines: string[] = [];
  if (r.compile && !r.compile.ok) lines.push(r.compile.output);
  for (const t of r.tests) if (t.status === "fail") lines.push(`  x ${t.name}: ${t.message}`);
  if (r.stderr.trim()) lines.push(`  stderr: ${r.stderr.trim().slice(0, 2000)}`);
  if (r.note) lines.push(`  note: ${r.note}`);
  return lines.join("\n");
}

const problems: string[] = [];
let checked = 0;

for (const meta of await listExercises()) {
  if (onlyExercise && meta.id !== onlyExercise) continue;
  const ex = await getExercise(meta.id);
  if (!ex) continue;
  const jobs = ex.languages
    .filter((lang) => available.has(lang) && (!onlyLang || lang === onlyLang))
    .map(async (lang: LangId) => {
      const solution = await getSolution(ex.id, lang);
      const starter = ex.files[lang]?.starter ?? "";
      const label = `${ex.id} / ${LANGUAGES[lang].label}`;
      if (solution === null) {
        problems.push(`${label}: missing solution`);
        return;
      }
      const sol = await runSubmission(ex.id, lang, solution);
      const st = await runSubmission(ex.id, lang, starter);
      checked++;
      const solOk = sol.status === "passed" && sol.planned >= 3;
      const starterMayFailCompile = ex.starterMayNotCompile?.includes(lang) ?? false;
      const starterPasses = st.tests.filter((t) => t.status === "pass").length;
      // Debugging exercises start from buggy code that passes some tests but not all.
      const stOk = ex.starterMayPass
        ? st.status === "failed" && starterPasses < st.planned
        : (st.status === "failed" && starterPasses === 0) || (starterMayFailCompile && st.status === "compile-error");
      const mark = solOk && stOk ? "ok  " : "FAIL";
      console.log(
        `${mark} ${label.padEnd(34)} solution: ${summary(sol).padEnd(14)} starter: ${summary(st).padEnd(18)} (${sol.compile?.ms ?? 0}+${sol.runMs} ms)`,
      );
      if (!solOk) problems.push(`${label} solution ${summary(sol)}\n${details(sol)}`);
      if (!stOk) problems.push(`${label} starter ${summary(st)} (expected: compiles, ${ex.starterMayPass ? "some failing" : "0 passing"})\n${details(st)}`);
    });
  await Promise.all(jobs);
}

// Every language folder needs all three files, even where the toolchain is missing.
for (const meta of await listExercises()) {
  for (const lang of meta.languages) {
    for (const kind of ["starter", "solution"]) {
      const file = path.join(EXERCISES_DIR, meta.id, lang, `${kind}.${LANGUAGES[lang].ext}`);
      await readFile(file).catch(() => problems.push(`${meta.id}/${lang}: missing ${kind} file`));
    }
  }
}

console.log(`\n${checked} exercise/language pairs checked.`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n`);
  console.log(problems.join("\n\n"));
  process.exit(1);
}
console.log("All good.");
