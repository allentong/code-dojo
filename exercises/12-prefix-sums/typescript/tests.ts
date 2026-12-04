import { eq, run, test, within } from "./dojo.js";
import { countPeriodsWithNet, Flows, longestBreakEven } from "./solution.js";

const next = (state: number): number => (state * 48271) % 2147483647;

// n seeded pseudo-random integers in [lo, hi], the same in every language.
function randomInts(n: number, seed: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  let state = seed;
  for (let i = 0; i < n; i++) {
    state = next(state);
    out.push(lo + (state % (hi - lo + 1)));
  }
  return out;
}

// Amounts that move the balance between the levels 0, 100, ..., 600, so many
// periods net to 0 and the counts pass 2^31.
function boundedWalk(n: number, seed: number): number[] {
  const out: number[] = [];
  let state = seed;
  let level = 0;
  for (let i = 0; i < n; i++) {
    state = next(state);
    const nextLevel = (state % 7) * 100;
    out.push(nextLevel - level);
    level = nextLevel;
  }
  return out;
}

function bruteCount(amounts: readonly number[], k: number): number {
  let count = 0;
  for (let i = 0; i < amounts.length; i++) {
    let sum = 0;
    for (let j = i; j < amounts.length; j++) {
      sum += amounts[j];
      if (sum === k) count++;
    }
  }
  return count;
}

function bruteLongest(amounts: readonly number[]): number {
  let best = 0;
  for (let i = 0; i < amounts.length; i++) {
    let sum = 0;
    for (let j = i; j < amounts.length; j++) {
      sum += amounts[j];
      if (sum === 0) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}

const randomLedgers = [3, 4, 5].map((seed) => randomInts(300, seed, -3, 3).map((x) => x * 100));

test("net: example from the prompt", () => {
  const flows = new Flows([500, -200, 300, -1000, 250]);
  eq(flows.net(0, 5), -150, "net(0, 5)");
  eq(flows.net(1, 3), 100, "net(1, 3)");
  eq(flows.net(0, 1), 500, "net(0, 1)");
  eq(flows.net(4, 5), 250, "net(4, 5)");
});
test("net: empty ranges are 0", () => {
  const flows = new Flows([500, -200, 300]);
  for (const i of [0, 1, 2, 3]) eq(flows.net(i, i), 0, `net(${i}, ${i})`);
});
test("net: empty ledger", () => eq(new Flows([]).net(0, 0), 0));
test("net: single day", () => {
  const flows = new Flows([-750]);
  eq(flows.net(0, 1), -750, "net(0, 1)");
  eq(flows.net(1, 1), 0, "net(1, 1)");
});
test("net: totals past 2^31", () => {
  const flows = new Flows([2_000_000_000, 2_000_000_000, 2_000_000_000, -1]);
  eq(flows.net(0, 3), 6_000_000_000, "net(0, 3)");
  eq(flows.net(1, 4), 3_999_999_999, "net(1, 4)");
});
test("net: 1,000,000 queries on 100,000 days within 2 s", () => {
  const n = 100_000;
  const amounts = randomInts(n, 5, -10_000, 10_000);
  const total = within(2000, "building and 1,000,000 queries", () => {
    const flows = new Flows(amounts);
    let state = 99;
    let sum = 0;
    for (let q = 0; q < 1_000_000; q++) {
      state = next(state);
      const a = state % (n + 1);
      state = next(state);
      const b = state % (n + 1);
      sum += flows.net(Math.min(a, b), Math.max(a, b));
    }
    return sum;
  });
  eq(total, -419_009_883_658, "sum of all answers");
});

test("periods with net: example from the prompt", () => eq(countPeriodsWithNet([100, -100, 100, -100], 0), 4));
test("periods with net: no days", () => eq(countPeriodsWithNet([], 0), 0));
test("periods with net: one day", () => {
  eq(countPeriodsWithNet([500], 500), 1, "k = 500");
  eq(countPeriodsWithNet([500], 0), 0, "k = 0");
});
test("periods with net: periods that start on day 0", () => {
  eq(countPeriodsWithNet([300, 200, -500, 500], 500), 3);
});
test("periods with net: negative amounts", () => eq(countPeriodsWithNet([100, -100, 100], 100), 3));
test("periods with net: negative target", () => eq(countPeriodsWithNet([-100, -200, 300, -300], -300), 3));
test("periods with net: every run of zero days counts", () => eq(countPeriodsWithNet([0, 0, 0, 0], 0), 10));
test("periods with net: matches brute force on random ledgers", () => {
  randomLedgers.forEach((amounts, i) => {
    for (const k of [0, 100, -200, 700]) {
      eq(countPeriodsWithNet(amounts, k), bruteCount(amounts, k), `ledger ${i}, k = ${k}`);
    }
  });
});
test("periods with net: 200,000 days within 2 s", () => {
  const walk = boundedWalk(200_000, 7);
  const drift = randomInts(200_000, 13, -500, 1000);
  const counts = within(2000, "three counts over 200,000 days", () => [
    countPeriodsWithNet(walk, 0),
    countPeriodsWithNet(walk, 300),
    countPeriodsWithNet(drift, 1500),
  ]);
  eq(counts[0], 2_857_086_211, "bounded walk, k = 0");
  eq(counts[1], 1_634_301_110, "bounded walk, k = 300");
  eq(counts[2], 829, "random amounts, k = 1500");
});

test("break-even: example from the prompt", () => eq(longestBreakEven([300, -100, -200, 500, -500, 100]), 5));
test("break-even: no days", () => eq(longestBreakEven([]), 0));
test("break-even: no run sums to 0", () => eq(longestBreakEven([100, 200]), 0));
test("break-even: one zero day", () => {
  eq(longestBreakEven([0]), 1, "[0]");
  eq(longestBreakEven([100, 0, 100]), 1, "[100, 0, 100]");
});
test("break-even: the whole ledger", () => eq(longestBreakEven([100, -100]), 2));
test("break-even: a run in the middle", () => eq(longestBreakEven([500, 100, -100, 200, -200]), 4));
test("break-even: keeps the earliest start", () => eq(longestBreakEven([100, -100, 100, -100]), 4));
test("break-even: matches brute force on random ledgers", () => {
  randomLedgers.forEach((amounts, i) => eq(longestBreakEven(amounts), bruteLongest(amounts), `ledger ${i}`));
});
test("break-even: 200,000 days within 2 s", () => {
  const drift = randomInts(200_000, 17, -1000, 1200);
  const walk = boundedWalk(200_000, 7);
  const lengths = within(2000, "two ledgers of 200,000 days", () => [longestBreakEven(drift), longestBreakEven(walk)]);
  eq(lengths[0], 531, "random amounts");
  eq(lengths[1], 199_997, "bounded walk");
});

await run();
