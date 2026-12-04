import { check, eq, run, test, within } from "./dojo.js";
import { formatCents, split } from "./solution.js";

function throwsError(body: () => unknown): boolean {
  try {
    body();
  } catch (err) {
    return err instanceof Error;
  }
  return false;
}

test("equal weights split evenly", () => {
  eq(split(1000, [1, 1]), [500, 500]);
  eq(split(10000, [1, 1, 1, 1]), [2500, 2500, 2500, 2500]);
});
test("a single weight takes the whole total", () => eq(split(999, [5]), [999]));
test("zero weights get nothing", () => {
  eq(split(1000, [0, 3, 1]), [0, 750, 250]);
  eq(split(10, [0, 1, 1, 0]), [0, 5, 5, 0]);
});
test("a zero total gives zero shares", () => eq(split(0, [1, 2, 3]), [0, 0, 0]));
test("no positive weight is an error", () => {
  check(throwsError(() => split(100, [0, 0])), "split(100, [0, 0]) should throw an Error");
  check(throwsError(() => split(100, [])), "split(100, []) should throw an Error");
});
test("shares always add up to the total", () => {
  const cases: Array<[number, number[]]> = [
    [7, [1, 1, 1]],
    [-7, [1, 1, 1]],
    [100, [1, 2]],
    [-999, [3, 5, 7]],
    [123457, [2, 3, 5, 7, 11]],
  ];
  for (const [total, weights] of cases) {
    const sum = split(total, weights).reduce((a, b) => a + b, 0);
    eq(sum, total, `sum of split(${total}, [${weights}])`);
  }
});
test("fewer cents than people", () => {
  eq(split(3, [1, 1, 1, 1, 1]), [1, 1, 1, 0, 0]);
  eq(split(100, [1, 1, 1]), [34, 33, 33]);
});
test("the leftover cent goes to the largest remainder", () => eq(split(100, [1, 2]), [33, 67]));
test("leftover cents go to the largest remainders first", () => eq(split(10, [1, 2, 4]), [1, 3, 6]));
test("equal remainders go to the lower index", () => {
  eq(split(10, [2, 1, 1]), [5, 3, 2]);
  eq(split(13, [2, 1, 1, 1]), [5, 3, 3, 2]);
});
test("percentages of a dollar split exactly", () => {
  eq(split(100, [71, 29]), [71, 29]);
  eq(split(100, [17, 29, 54]), [17, 29, 54]);
});
test("large totals split exactly", () => eq(split(10_000_000_000, [31, 69]), [3_100_000_000, 6_900_000_000]));
test("a negative total splits like a refund", () => {
  eq(split(-100, [1, 1, 1]), [-34, -33, -33]);
  eq(split(-100, [1, 2]), [-33, -67]);
});
test("a negative total mirrors the positive split", () => {
  eq(split(-13, [2, 1, 1, 1]), [-5, -3, -3, -2]);
  eq(split(-101, [1, 1]), [-51, -50]);
  eq(split(-10, [1, 2, 4]), [-1, -3, -6]);
});
test("formatCents groups thousands with commas", () => {
  eq(formatCents(1234567), "$12,345.67");
  eq(formatCents(99999), "$999.99");
  eq(formatCents(100000099), "$1,000,000.99");
  eq(formatCents(123456789012), "$1,234,567,890.12");
});
test("formatCents always shows two cent digits", () => {
  eq(formatCents(5), "$0.05");
  eq(formatCents(0), "$0.00");
  eq(formatCents(1205), "$12.05");
  eq(formatCents(100000), "$1,000.00");
});
test("formatCents puts the minus sign before the dollar sign", () => {
  eq(formatCents(-5), "-$0.05");
  eq(formatCents(-100000), "-$1,000.00");
  eq(formatCents(-1234567), "-$12,345.67");
});
test("200,000 weights within 1 second", () => {
  const weights = Array.from({ length: 200_000 }, (_, i) => (i * 7919) % 1000);
  const shares = within(1000, "split among 200,000 weights", () => split(1_234_567_891, weights));
  eq(shares.reduce((a, b) => a + b, 0), 1_234_567_891, "sum of shares");
  let checksum = 0;
  for (const [i, share] of shares.entries()) checksum = (checksum + share * (i + 1)) % 1_000_000_007;
  eq([shares[1], shares[199_999], checksum], [11_357, 1001, 321_315_332], "shares[1], shares[199999] and checksum");
});

await run();
