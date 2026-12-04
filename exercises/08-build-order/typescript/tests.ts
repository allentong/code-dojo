import { eq, run, test } from "./dojo.js";
import { type BuildResult, buildOrder } from "./solution.js";

const ordered = (...order: string[]): BuildResult => ({ ok: true, order });
const blocked = (...tasks: string[]): BuildResult => ({ ok: false, blocked: tasks });

test("no tasks", () => eq(buildOrder([], []), ordered()));
test("without dependencies the order is alphabetical", () => {
  eq(buildOrder(["c", "a", "b"], []), ordered("a", "b", "c"));
});
test("a chain runs in dependency order", () => {
  eq(buildOrder(["c", "b", "a"], [["c", "b"], ["b", "a"]]), ordered("c", "b", "a"));
});
test("diamond", () => {
  const deps: Array<[string, string]> = [["a", "b"], ["a", "c"], ["b", "d"], ["c", "d"]];
  eq(buildOrder(["d", "c", "b", "a"], deps), ordered("a", "b", "c", "d"));
});
test("the smallest ready task goes first", () => {
  eq(buildOrder(["c", "b", "a"], [["c", "a"]]), ordered("b", "c", "a"));
});
test("tasks become ready as their prerequisites finish", () => {
  eq(buildOrder(["x", "y", "a", "b"], [["y", "a"], ["x", "b"]]), ordered("x", "b", "y", "a"));
});
test("a two-task cycle blocks both", () => {
  eq(buildOrder(["a", "b"], [["a", "b"], ["b", "a"]]), blocked("a", "b"));
});
test("a task that depends on itself is blocked", () => {
  eq(buildOrder(["a", "b"], [["a", "a"]]), blocked("a"));
});
test("a cycle also blocks the tasks downstream of it", () => {
  const deps: Array<[string, string]> = [["a", "b"], ["b", "c"], ["c", "b"], ["c", "d"]];
  eq(buildOrder(["a", "b", "c", "d"], deps), blocked("b", "c", "d"));
});
test("duplicate dependencies are harmless", () => {
  eq(buildOrder(["a", "b"], [["a", "b"], ["a", "b"]]), ordered("a", "b"));
});
test("a 1,000-task chain with its dependencies listed in reverse", () => {
  const names = Array.from({ length: 1000 }, (_, i) => `t${String(i).padStart(4, "0")}`);
  const deps = names.slice(1).map((name, i): [string, string] => [names[i], name]).reverse();
  eq(buildOrder(names.toReversed(), deps), ordered(...names));
});

await run();
