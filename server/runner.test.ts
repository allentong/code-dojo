import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { detectToolchains } from "./languages.ts";
import { parseProtocol, runSubmission } from "./runner.ts";

test("parseProtocol reads plan, results and loose output", () => {
  const p = parseProtocol(
    ["before tests", "@@DOJO\tPLAN\t2", "@@DOJO\tSTART\tone", "@@DOJO\tPASS\tone", "@@DOJO\tSTART\ttwo", "printed", "@@DOJO\tFAIL\ttwo\texpected 1\\ngot 2", "@@DOJO\tDONE", ""].join("\n"),
  );
  assert.equal(p.planned, 2);
  assert.equal(p.done, true);
  assert.equal(p.loose, "before tests");
  assert.deepEqual(p.tests, [
    { name: "one", status: "pass", output: undefined },
    { name: "two", status: "fail", message: "expected 1\ngot 2", output: "printed" },
  ]);
  assert.equal(p.unfinished, null);
});

test("parseProtocol finds a marker after output printed without a newline", () => {
  const p = parseProtocol("@@DOJO\tPLAN\t1\n@@DOJO\tSTART\tone\ndebug@@DOJO\tPASS\tone\nloose@@DOJO\tDONE\n");
  assert.deepEqual(p.tests, [{ name: "one", status: "pass", output: "debug" }]);
  assert.equal(p.done, true);
  assert.equal(p.loose, "loose");
});

test("parseProtocol unescapes names and reports an unfinished test", () => {
  const p = parseProtocol("@@DOJO\tPLAN\t1\n@@DOJO\tSTART\ta\\tb \\\\ c\nhalf");
  assert.deepEqual(p.unfinished, { name: "a\tb \\ c", output: ["half"] });
  assert.equal(p.done, false);
});

const python = (await detectToolchains()).find((t) => t.id === "python")?.available;
const solution = await readFile(path.resolve(import.meta.dirname, "../exercises/01-brackets/python/solution.py"), "utf8");
const inBody = (code: string) => solution.replace('    stack: list[str] = []\n', `    ${code}\n    stack: list[str] = []\n`);

test("a solution that prints without a newline still passes", { skip: !python && "python3 not installed" }, async () => {
  const r = await runSubmission("01-brackets", "python", inBody('print("dbg", end="")'));
  assert.equal(r.status, "passed", JSON.stringify(r.tests.filter((t) => t.status === "fail")));
  assert.ok(r.tests.some((t) => t.output?.startsWith("dbg")));
});

test("a solution that prints past the output cap still gets its results", { skip: !python && "python3 not installed" }, async () => {
  const r = await runSubmission("01-brackets", "python", `${solution}\nprint("x" * 400_000)\n`);
  assert.equal(r.status, "passed", r.note);
  assert.equal(r.tests.length, r.planned);
  assert.match(r.note ?? "", /too long/);
});
