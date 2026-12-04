import assert from "node:assert/strict";
import { test } from "node:test";
import { runProcess, Semaphore } from "./process.ts";

const node = process.execPath;
const opts = { cwd: import.meta.dirname, timeoutMs: 10_000 };

test("runProcess captures output and the exit code", async () => {
  const r = await runProcess(node, ["-e", "console.log('hi'); console.error('oops'); process.exit(3)"], opts);
  assert.equal(r.stdout, "hi\n");
  assert.equal(r.stderr, "oops\n");
  assert.equal(r.code, 3);
  assert.equal(r.truncated, false);
});

test("runProcess keeps marker lines that come after the output cap", async () => {
  const script = `
    console.log("@@DOJO\\tSTART\\tfirst");
    for (let i = 0; i < 200; i++) console.log("debug line " + i + " " + "x".repeat(50));
    process.stdout.write("no newline before the marker");
    console.log("@@DOJO\\tPASS\\tfirst");
    console.log("@@DOJO\\tDONE");
  `;
  // About 13 KB of output: over the 4 KB cap, under the 16 KB point where the program is killed.
  const r = await runProcess(node, ["-e", script], { ...opts, maxBytes: 4096, keepMarker: "@@DOJO\t" });
  assert.equal(r.truncated, true);
  assert.ok(r.stdout.startsWith("@@DOJO\tSTART\tfirst\n"));
  assert.ok(r.stdout.endsWith("@@DOJO\tPASS\tfirst\n@@DOJO\tDONE\n"), r.stdout.slice(-200));
  assert.equal(r.code, 0);
  assert.ok(r.stdout.length < 4096 + 100, `kept ${r.stdout.length} chars`);
});

test("runProcess kills a program that floods stdout", async () => {
  const r = await runProcess(node, ["-e", "for (;;) process.stdout.write('y'.repeat(4096))"], { ...opts, maxBytes: 4096 });
  assert.equal(r.truncated, true);
  assert.equal(r.timedOut, false);
  assert.equal(r.signal, "SIGKILL");
});

test("runProcess times out", async () => {
  const r = await runProcess(node, ["-e", "setTimeout(() => {}, 60_000)"], { ...opts, timeoutMs: 200 });
  assert.equal(r.timedOut, true);
  assert.ok(r.ms < 5_000);
});

test("runProcess kills background processes the command started", async () => {
  // The child prints a grandchild's pid and exits; the grandchild would sleep for a minute.
  const script = `
    const { spawn } = require("node:child_process");
    const g = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60_000)"], { stdio: "inherit" });
    console.log(g.pid);
    process.exit(0);
  `;
  const r = await runProcess(node, ["-e", script], opts);
  assert.equal(r.code, 0);
  assert.ok(r.ms < 5_000, `took ${r.ms}ms: waited for the background process`);
  const pid = Number(r.stdout.trim());
  assert.ok(pid > 0);
  const deadline = Date.now() + 3_000;
  while (alive(pid) && Date.now() < deadline) await new Promise((res) => setTimeout(res, 50));
  assert.equal(alive(pid), false, "background process still running");
});

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

test("runProcess reports a missing command instead of throwing", async () => {
  const r = await runProcess("definitely-not-a-real-command", [], opts);
  assert.equal(r.code, -1);
  assert.match(r.stderr, /could not start/);
});

test("Semaphore never runs more tasks than its limit", async () => {
  const sem = new Semaphore(1);
  let running = 0;
  let peak = 0;
  const enter = () => {
    running++;
    peak = Math.max(peak, running);
  };
  const short = () => {
    enter();
    return new Promise<void>((res) => setTimeout(() => (running--, res()), 5));
  };
  let releaseFirst = () => {};
  const first = sem.use(() => {
    enter();
    return new Promise<void>((res) => {
      releaseFirst = () => (running--, res());
    });
  });
  const second = sem.use(short);
  let third: Promise<void> | undefined;
  // A newcomer arriving right after the first task ends, before the waiting task resumes, must still wait.
  releaseFirst();
  queueMicrotask(() => {
    third = sem.use(short);
  });
  await first;
  await second;
  await third;
  assert.equal(peak, 1);
});

test("Semaphore runs up to its limit in parallel and returns results", async () => {
  const sem = new Semaphore(3);
  let running = 0;
  let peak = 0;
  const results = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      sem.use(async () => {
        running++;
        peak = Math.max(peak, running);
        await new Promise((res) => setTimeout(res, 2 + (i % 3)));
        running--;
        return i * 2;
      }),
    ),
  );
  assert.deepEqual(results, Array.from({ length: 12 }, (_, i) => i * 2));
  assert.equal(peak, 3);
});

test("Semaphore frees the slot when a task throws", async () => {
  const sem = new Semaphore(1);
  await assert.rejects(sem.use(() => Promise.reject(new Error("boom"))), /boom/);
  assert.equal(await sem.use(async () => "next"), "next");
});
