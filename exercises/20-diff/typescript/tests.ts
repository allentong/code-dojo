import { check, eq, run, test, within } from "./dojo.js";
import { diffLines, editDistance } from "./solution.js";

// A fixed pseudo-random sequence, the same in every language.
function lcg(count: number): number[] {
  const out: number[] = [];
  let state = 1;
  for (let i = 0; i < count; i++) {
    state = (state * 48271) % 2147483647;
    out.push(state);
  }
  return out;
}

test("edit distance: identical strings", () => {
  eq(editDistance("kitten", "kitten"), 0);
  eq(editDistance("", ""), 0);
});
test("edit distance: to and from the empty string", () => {
  eq(editDistance("", "abc"), 3);
  eq(editDistance("abc", ""), 3);
});
test("edit distance: one substitution", () => eq(editDistance("cat", "cut"), 1));
test("edit distance: classic examples", () => {
  eq(editDistance("kitten", "sitting"), 3);
  eq(editDistance("flaw", "lawn"), 2);
  eq(editDistance("intention", "execution"), 5);
});
test("edit distance: is symmetric", () => {
  eq(editDistance("sunday", "saturday"), 3);
  eq(editDistance("saturday", "sunday"), 3);
});
test("edit distance: case matters", () => eq(editDistance("Ada", "ada"), 1));
test("edit distance: nothing in common", () => {
  eq(editDistance("abc", "xyz"), 3);
  eq(editDistance("ab", "xyz"), 3);
});
test("edit distance: two long strings within 2 s", () => {
  const chars = lcg(4000)
    .map((s) => "abcd"[s % 4])
    .join("");
  const a = chars.slice(0, 2000);
  const b = chars.slice(2000);
  const distance = within(2000, "editDistance on 2,000 x 2,000", () => editDistance(a, b));
  eq(distance, 1058);
});
test("diff: both files empty", () => eq(diffLines([], []), []));
test("diff: identical files keep every line", () => {
  eq(diffLines(["a", "b", "c"], ["a", "b", "c"]), ["  a", "  b", "  c"]);
});
test("diff: every line added or removed", () => {
  eq(diffLines([], ["x", "y"]), ["+ x", "+ y"]);
  eq(diffLines(["x", "y"], []), ["- x", "- y"]);
});
test("diff: one changed line is a removal then an addition", () => {
  eq(diffLines(["a", "b", "c"], ["a", "B", "c"]), ["  a", "- b", "+ B", "  c"]);
  eq(diffLines(["x"], ["y"]), ["- x", "+ y"]);
});
test("diff: lines inserted in the middle", () => {
  eq(diffLines(["a", "d"], ["a", "b", "c", "d"]), ["  a", "+ b", "+ c", "  d"]);
});
test("diff: keeps the longest common part", () => {
  eq(diffLines(["a", "b", "c", "d", "e"], ["e", "a", "b", "c", "d"]), ["+ e", "  a", "  b", "  c", "  d", "- e"]);
  eq(diffLines(["e", "a", "b", "c", "d"], ["a", "b", "c", "d", "e"]), ["- e", "  a", "  b", "  c", "  d", "+ e"]);
});
test("diff: ties prefer removing from a", () => {
  eq(diffLines(["a", "b"], ["b", "a"]), ["- a", "  b", "+ a"]);
  eq(diffLines(["x", "x", "y"], ["x", "y", "y"]), ["  x", "- x", "  y", "+ y"]);
});
test("diff: lines are compared exactly", () => {
  eq(diffLines(["a", "", "b "], ["a", "", "b"]), ["  a", "  ", "- b ", "+ b"]);
});
test("diff: config file", () => {
  eq(
    diffLines(
      ["host = example.com", "port = 8080", "debug = false", "workers = 4"],
      ["host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30"],
    ),
    ["  host = example.com", "- port = 8080", "+ port = 9090", "  debug = false", "  workers = 4", "+ timeout = 30"],
  );
});
test("diff: two 1,000-line files within 2 s", () => {
  const lines = lcg(2000).map((s) => `item ${s % 30}`);
  const a = lines.slice(0, 1000);
  const b = lines.slice(1000);
  const diff = within(2000, "diffLines on 1,000 x 1,000", () => diffLines(a, b));
  const kept = diff.filter((line) => line.startsWith("  ")).length;
  eq(kept, 303, "kept lines (the LCS length)");
  eq(diff.length, 1697, "diff length");
  eq(diff.slice(0, 6), ["+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"], "first six lines");
  const side = (keep: string) => diff.filter((line) => line[0] === keep || line[0] === " ").map((line) => line.slice(2));
  check(JSON.stringify(side("-")) === JSON.stringify(a), "kept and removed lines don't rebuild a");
  check(JSON.stringify(side("+")) === JSON.stringify(b), "kept and added lines don't rebuild b");
});

await run();
