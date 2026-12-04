import { eq, run, test, within } from "./dojo.js";
import { countPairsAtMost, reconcile } from "./solution.js";

test("reconcile: both lists empty", () => eq(reconcile([], []), [[], []]));
test("reconcile: one list empty", () => {
  eq(reconcile([1, 2, 3], []), [[1, 2, 3], []]);
  eq(reconcile([], [4, 5]), [[], [4, 5]]);
});
test("reconcile: identical lists", () => eq(reconcile([2, 4, 6], [2, 4, 6]), [[], []]));
test("reconcile: interleaved ids", () => eq(reconcile([1, 3, 5, 7], [2, 3, 6, 7, 9]), [[1, 5], [2, 6, 9]]));
test("reconcile: leftovers after one list runs out", () => {
  eq(reconcile([10, 20, 30, 40, 50], [20]), [[10, 30, 40, 50], []]);
  eq(reconcile([5], [1, 2, 3, 5, 8, 13]), [[], [1, 2, 3, 8, 13]]);
});
test("reconcile: disjoint ranges", () => {
  eq(reconcile([1, 2, 3], [7, 8, 9]), [[1, 2, 3], [7, 8, 9]]);
  eq(reconcile([7, 8, 9], [1, 2, 3]), [[7, 8, 9], [1, 2, 3]]);
});
test("reconcile: single ids", () => {
  eq(reconcile([4], [4]), [[], []]);
  eq(reconcile([4], [5]), [[4], [5]]);
});

test("pairs: fewer than two amounts", () => {
  eq(countPairsAtMost([], 100), 0);
  eq(countPairsAtMost([5], 100), 0);
});
test("pairs: small example", () => eq(countPairsAtMost([1, 2, 3, 4, 5], 6), 6));
test("pairs: every pair fits", () => eq(countPairsAtMost([1, 2, 3, 4], 100), 6));
test("pairs: no pair fits", () => eq(countPairsAtMost([10, 20, 30], 15), 0));
test("pairs: repeated amounts count by index", () => {
  eq(countPairsAtMost([2, 2, 2, 2], 4), 6, "limit 4");
  eq(countPairsAtMost([2, 2, 2, 2], 3), 0, "limit 3");
});
test("pairs: negative amounts", () => {
  eq(countPairsAtMost([-5, -2, 0, 3, 7], 1), 5, "limit 1");
  eq(countPairsAtMost([-5, -2, 0, 3, 7], -7), 1, "limit -7");
  eq(countPairsAtMost([-5, -2, 0, 3, 7], -8), 0, "limit -8");
});
test("pairs: an amount is never paired with itself", () => {
  eq(countPairsAtMost([1, 5], 2), 0, "[1, 5] limit 2");
  eq(countPairsAtMost([3, 3], 6), 1, "[3, 3] limit 6");
});
test("pairs: a sum equal to the limit counts", () => {
  eq(countPairsAtMost([-3, 3], 0), 1, "limit 0");
  eq(countPairsAtMost([-3, 3], -1), 0, "limit -1");
});

test("reconcile: large lists in one pass", () => {
  const n = 1_000_000;
  const a = Array.from({ length: n }, (_, i) => 2 * i);
  const b = Array.from({ length: n }, (_, i) => 3 * i);
  const onlyInA = a.filter((x) => x % 3 !== 0);
  const onlyInB = b.filter((x) => x % 2 !== 0 || x >= 2 * n);
  const result = within(1000, "reconcile on 1,000,000 ids each", () => reconcile(a, b));
  eq(result[0].length, onlyInA.length, "onlyInA length");
  eq(result[1].length, onlyInB.length, "onlyInB length");
  eq(result, [onlyInA, onlyInB]);
});
test("pairs: large input, more than 2^31 pairs", () => {
  // -50,000 to 49,999, each twice.
  const amounts = Array.from({ length: 200_000 }, (_, i) => Math.floor(i / 2) - 50_000);
  const count = within(1000, "countPairsAtMost on 200,000 amounts", () => countPairsAtMost(amounts, 10));
  eq(count, 10_002_249_862);
});

await run();
