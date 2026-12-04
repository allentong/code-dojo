// Test helpers for TypeScript exercises. The server copies this file next to
// your solution.ts and the exercise's tests.ts.
import { inspect, isDeepStrictEqual } from "node:util";

type Body = () => void | Promise<void>;

const tests: Array<{ name: string; body: Body }> = [];

class Failure extends Error {}

export function test(name: string, body: Body): void {
  tests.push({ name, body });
}

/** Deep equality (Maps, Sets, arrays and objects included). */
export function eq<T>(actual: T, expected: T, label?: string): void {
  if (!isDeepStrictEqual(actual, expected)) {
    const prefix = label ? `${label}: ` : "";
    throw new Failure(`${prefix}expected ${show(expected)}, got ${show(actual)}`);
  }
}

export function check(condition: boolean, message: string): void {
  if (!condition) throw new Failure(message);
}

/** Runs `body` and fails unless it finishes within `ms` milliseconds. */
export function within<T>(ms: number, what: string, body: () => T): T {
  const start = performance.now();
  const result = body();
  const took = Math.round(performance.now() - start);
  if (took > ms) throw new Failure(`${what} took ${took} ms; the limit is ${ms} ms`);
  return result;
}

export async function run(): Promise<void> {
  emit("PLAN", String(tests.length));
  for (const t of tests) {
    emit("START", t.name);
    try {
      await t.body();
      emit("PASS", t.name);
    } catch (err) {
      emit("FAIL", t.name, describe(err));
    }
  }
  emit("DONE");
}

function show(value: unknown): string {
  return inspect(value, { depth: 6, breakLength: Infinity, maxArrayLength: 20, maxStringLength: 200 });
}

function describe(err: unknown): string {
  if (err instanceof Failure) return err.message;
  if (err instanceof Error) {
    const where = (err.stack ?? "").split("\n").find((line) => line.includes("solution.ts"));
    const loc = where ? ` (${where.trim().replace(/^at\s+/, "").replace(/.*\((.*)\)$/, "$1").replace(/^.*\//, "")})` : "";
    return `threw ${err.name}: ${err.message}${loc}`;
  }
  return `threw ${show(err)}`;
}

function escape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\r/g, "\\r").replace(/\n/g, "\\n");
}

function emit(...parts: string[]): void {
  process.stdout.write(["@@DOJO", ...parts.map(escape)].join("\t") + "\n");
}
