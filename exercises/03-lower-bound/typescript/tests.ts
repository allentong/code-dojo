import { eq, run, test, within } from "./dojo.js";
import { lowerBound } from "./solution.js";

const sample = [1, 3, 3, 3, 7, 9];

test("empty array returns 0", () => eq(lowerBound([], 5), 0));
test("single element", () => {
  eq(lowerBound([5], 4), 0, "target 4");
  eq(lowerBound([5], 5), 0, "target 5");
  eq(lowerBound([5], 6), 1, "target 6");
});
test("target below every element returns 0", () => eq(lowerBound(sample, 0), 0));
test("target above every element returns the length", () => eq(lowerBound([2, 4, 6], 7), 3));
test("duplicates return the first match", () => eq(lowerBound(sample, 3), 1));
test("target between elements", () => {
  eq(lowerBound(sample, 4), 4, "target 4");
  eq(lowerBound(sample, 8), 5, "target 8");
  eq(lowerBound(sample, 10), 6, "target 10");
});
test("all elements equal", () => {
  const xs = [2, 2, 2, 2];
  eq(lowerBound(xs, 1), 0, "target 1");
  eq(lowerBound(xs, 2), 0, "target 2");
  eq(lowerBound(xs, 3), 4, "target 3");
});
test("negative numbers", () => {
  const xs = [-10, -5, 0, 5, 10];
  eq(lowerBound(xs, -7), 1, "target -7");
  eq(lowerBound(xs, -10), 0, "target -10");
  eq(lowerBound(xs, 11), 5, "target 11");
});
test("every target from -1 to 20 on even numbers", () => {
  const xs = Array.from({ length: 10 }, (_, i) => 2 * i);
  for (let t = -1; t <= 20; t++) {
    eq(lowerBound(xs, t), Math.floor((t + 1) / 2), `target ${t}`);
  }
});
test("200,000 queries on 1,000,000 elements within 2 seconds", () => {
  const xs = Array.from({ length: 1_000_000 }, (_, i) => 2 * i);
  const queries = Array.from({ length: 200_000 }, (_, j) => (j * 7919) % 2_000_001);
  const results = within(2000, "200,000 lookups", () => queries.map((q) => lowerBound(xs, q)));
  for (const [j, q] of queries.entries()) {
    const expected = Math.floor((q + 1) / 2);
    if (results[j] !== expected) eq(results[j], expected, `target ${q}`);
  }
});

await run();
