import { eq, run, test, within } from "./dojo.js";
import { bestSchedule, fewestCoins, waysToPay } from "./solution.js";

test("fewest coins: amount 0 needs no coins", () => {
  eq(fewestCoins([1, 5, 10], 0), 0);
  eq(fewestCoins([], 0), 0);
});
test("fewest coins: standard coins in any order", () => {
  eq(fewestCoins([1, 5, 10, 25], 63), 6);
  eq(fewestCoins([25, 10, 5, 1], 30), 2);
});
test("fewest coins: largest coin first is not always best", () => {
  eq(fewestCoins([1, 3, 4], 6), 2);
  eq(fewestCoins([1, 5, 6, 9], 11), 2);
  eq(fewestCoins([6, 4], 8), 2);
});
test("fewest coins: impossible amounts give -1", () => {
  eq(fewestCoins([2], 3), -1);
  eq(fewestCoins([5, 10], 3), -1);
  eq(fewestCoins([], 7), -1);
});
test("fewest coins: one denomination", () => {
  eq(fewestCoins([7], 7), 1);
  eq(fewestCoins([7], 700), 100);
  eq(fewestCoins([7], 701), -1);
});
test("fewest coins: amount 10,000 within 2 s", () => {
  within(2000, "two calls with amount 10,000", () => {
    eq(fewestCoins([83, 186, 408, 419], 10_000), 25);
    eq(fewestCoins([1, 7, 23, 89, 233, 611], 10_000), 20);
  });
});
test("ways to pay: amount 0 has exactly one way", () => {
  eq(waysToPay([1, 2, 5], 0), 1);
  eq(waysToPay([], 0), 1);
});
test("ways to pay: small examples", () => {
  eq(waysToPay([1, 2, 5], 5), 4);
  eq(waysToPay([2, 5, 3, 6], 10), 5);
});
test("ways to pay: the order of coins doesn't matter", () => {
  eq(waysToPay([1, 2], 3), 2);
  eq(waysToPay([2, 1], 4), 3);
});
test("ways to pay: no way to pay", () => {
  eq(waysToPay([2], 3), 0);
  eq(waysToPay([5, 10], 3), 0);
  eq(waysToPay([], 5), 0);
});
test("ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s", () => {
  const ways = within(2000, "waysToPay with amount 10,000", () => waysToPay([1, 2, 5, 10, 20, 50, 100, 200], 10_000));
  eq(ways, 1_133_873_304_647_601);
});
test("best schedule: no slots", () => eq(bestSchedule([]), 0));
test("best schedule: one slot", () => eq(bestSchedule([7]), 7));
test("best schedule: two slots take the larger", () => {
  eq(bestSchedule([3, 9]), 9);
  eq(bestSchedule([9, 3]), 9);
});
test("best schedule: every other slot", () => eq(bestSchedule([2, 7, 9, 3, 1]), 12));
test("best schedule: skipping two slots in a row can win", () => {
  eq(bestSchedule([5, 1, 1, 5]), 10);
  eq(bestSchedule([2, 1, 1, 9, 1, 1, 9]), 20);
});
test("best schedule: zero payouts", () => {
  eq(bestSchedule([0, 0, 0]), 0);
  eq(bestSchedule([0, 5, 0]), 5);
});
test("best schedule: totals above 2^31", () => {
  eq(bestSchedule([2_000_000_000, 1, 2_000_000_000, 1, 2_000_000_000]), 6_000_000_000);
});
test("best schedule: 1,000,000 slots within 2 s", () => {
  const payouts: number[] = [];
  let state = 1;
  for (let i = 0; i < 1_000_000; i++) {
    state = (state * 48271) % 2147483647;
    payouts.push(state % 10_000);
  }
  const best = within(2000, "bestSchedule on 1,000,000 slots", () => bestSchedule(payouts));
  eq(best, 2_933_008_602);
});

await run();
