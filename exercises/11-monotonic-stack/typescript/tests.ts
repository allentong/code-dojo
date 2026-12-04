import { eq, run, test, within } from "./dojo.js";
import { daysUntilHigher, largestRectangle, rollingMax } from "./solution.js";

// n seeded pseudo-random integers in [lo, hi], the same in every language.
function randomInts(n: number, seed: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  let state = seed;
  for (let i = 0; i < n; i++) {
    state = (state * 48271) % 2147483647;
    out.push(lo + (state % (hi - lo + 1)));
  }
  return out;
}

// n values (n even) falling from n/2 to 1, then rising from 1 to n/2.
function valley(n: number): number[] {
  const half = n / 2;
  return Array.from({ length: n }, (_, i) => (i < half ? half - i : i - half + 1));
}

// Reports the first differing index instead of printing a million values.
function sameArray(what: string, actual: readonly number[], expected: readonly number[]): void {
  eq(actual.length, expected.length, `${what} length`);
  const i = expected.findIndex((e, j) => actual[j] !== e);
  if (i >= 0) eq(actual[i], expected[i], `${what}[${i}]`);
}

function bruteDays(prices: readonly number[]): number[] {
  return prices.map((p, i) => {
    for (let j = i + 1; j < prices.length; j++) if (prices[j] > p) return j - i;
    return 0;
  });
}

function bruteRollingMax(values: readonly number[], k: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + k <= values.length; i++) out.push(Math.max(...values.slice(i, i + k)));
  return out;
}

function bruteRectangle(heights: readonly number[]): number {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    let low = heights[i];
    for (let j = i; j < heights.length; j++) {
      low = Math.min(low, heights[j]);
      best = Math.max(best, low * (j - i + 1));
    }
  }
  return best;
}

test("days until higher: example from the prompt", () => {
  eq(daysUntilHigher([73, 74, 75, 71, 69, 72, 76, 73]), [1, 1, 4, 2, 1, 1, 0, 0]);
});
test("days until higher: no days", () => eq(daysUntilHigher([]), []));
test("days until higher: one day", () => eq(daysUntilHigher([5]), [0]));
test("days until higher: an equal price is not higher", () => {
  eq(daysUntilHigher([3, 3, 3]), [0, 0, 0], "[3, 3, 3]");
  eq(daysUntilHigher([3, 3, 4]), [2, 1, 0], "[3, 3, 4]");
});
test("days until higher: falling prices all wait for the last day", () => {
  eq(daysUntilHigher([5, 4, 3, 2, 1, 6]), [5, 4, 3, 2, 1, 0]);
});
test("days until higher: rising prices wait one day each", () => {
  eq(daysUntilHigher([1, 2, 3, 4]), [1, 1, 1, 0]);
});
test("days until higher: matches brute force on 2,000 random prices", () => {
  const prices = randomInts(2000, 11, 1, 50);
  sameArray("days", daysUntilHigher(prices), bruteDays(prices));
});
test("days until higher: 1,000,000 days within 2 s", () => {
  const n = 1_000_000;
  const half = n / 2;
  const prices = valley(n);
  const expected = prices.map((_, i) => (i === 0 || i === n - 1 ? 0 : i < half ? n - 2 * i : 1));
  const got = within(2000, "1,000,000 days", () => daysUntilHigher(prices));
  sameArray("days", got, expected);
});

test("rolling max: example from the prompt", () => {
  eq(rollingMax([1, 3, -1, -3, 5, 3, 6, 7], 3), [3, 3, 5, 5, 6, 7]);
});
test("rolling max: a window of 1 returns the values", () => eq(rollingMax([4, -2, 7], 1), [4, -2, 7]));
test("rolling max: one window covers every value", () => eq(rollingMax([4, -2, 7, 1], 4), [7]));
test("rolling max: one value", () => eq(rollingMax([7], 1), [7]));
test("rolling max: repeated values", () => {
  eq(rollingMax([5, 5, 1, 1], 2), [5, 5, 1], "[5, 5, 1, 1], k = 2");
  eq(rollingMax([4, 4, 4, 2, 4], 3), [4, 4, 4], "[4, 4, 4, 2, 4], k = 3");
});
test("rolling max: negative values", () => eq(rollingMax([-5, -2, -8, -1], 2), [-2, -2, -1]));
test("rolling max: matches brute force on 2,000 random values", () => {
  const values = randomInts(2000, 23, -1000, 1000);
  for (const k of [1, 2, 3, 10, 100, 1999, 2000]) {
    sameArray(`k = ${k}`, rollingMax(values, k), bruteRollingMax(values, k));
  }
});
test("rolling max: 1,000,000 values, window 100,000, within 2 s", () => {
  const n = 1_000_000;
  const k = 100_000;
  const values = valley(n);
  // In a valley the max of a window is at one of its two ends.
  const expected = Array.from({ length: n - k + 1 }, (_, i) => Math.max(values[i], values[i + k - 1]));
  const got = within(2000, "1,000,000 values", () => rollingMax(values, k));
  sameArray("maxes", got, expected);
});

test("largest rectangle: example from the prompt", () => eq(largestRectangle([2, 1, 5, 6, 2, 3]), 10));
test("largest rectangle: no bars", () => eq(largestRectangle([]), 0));
test("largest rectangle: one bar", () => eq(largestRectangle([7]), 7));
test("largest rectangle: zero heights", () => eq(largestRectangle([0, 0, 0]), 0));
test("largest rectangle: equal heights", () => eq(largestRectangle([3, 3, 3, 3]), 12));
test("largest rectangle: rising and falling bars", () => {
  eq(largestRectangle([1, 2, 3, 4, 5]), 9, "rising");
  eq(largestRectangle([5, 4, 3, 2, 1]), 9, "falling");
  eq(largestRectangle([2, 4]), 4, "[2, 4]");
});
test("largest rectangle: a zero bar splits the chart", () => eq(largestRectangle([4, 4, 0, 3, 3, 3]), 9));
test("largest rectangle: area past 2^31", () => {
  eq(largestRectangle([2_000_000_000, 2_000_000_000]), 4_000_000_000);
});
test("largest rectangle: matches brute force on 500 random bars", () => {
  const heights = randomInts(500, 37, 0, 30);
  eq(largestRectangle(heights), bruteRectangle(heights));
});
test("largest rectangle: 1,000,000 bars within 2 s", () => {
  const heights = valley(1_000_000);
  eq(within(2000, "1,000,000 bars", () => largestRectangle(heights)), 62_500_250_000);
});

await run();
