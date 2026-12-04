import { eq, run, test, within } from "./dojo.js";
import { merge } from "./solution.js";

test("no intervals", () => eq(merge([]), []));
test("a single interval", () => eq(merge([[1, 3]]), [[1, 3]]));
test("overlapping intervals merge", () => {
  eq(merge([[1, 3], [2, 6], [8, 10], [15, 18]]), [[1, 6], [8, 10], [15, 18]]);
});
test("touching intervals merge", () => eq(merge([[1, 4], [4, 5]]), [[1, 5]]));
test("a gap keeps intervals apart", () => eq(merge([[1, 2], [3, 4]]), [[1, 2], [3, 4]]));
test("contained intervals disappear", () => eq(merge([[1, 10], [2, 3], [4, 5]]), [[1, 10]]));
test("unsorted input", () => {
  eq(merge([[8, 9], [1, 3], [2, 4], [6, 7]]), [[1, 4], [6, 7], [8, 9]]);
});
test("duplicate intervals", () => eq(merge([[2, 3], [2, 3]]), [[2, 3]]));
test("negative and zero-width intervals", () => {
  eq(merge([[-5, -1], [-1, -1], [0, 0]]), [[-5, -1], [0, 0]]);
});
test("a chain of touching intervals", () => eq(merge([[1, 2], [2, 3], [3, 4], [4, 5]]), [[1, 5]]));
test("the input is not modified", () => {
  const input: Array<[number, number]> = [[8, 9], [1, 3], [2, 4]];
  const before = structuredClone(input);
  merge(input);
  eq(input, before);
});
test("10,000 touching intervals in reverse order merge into one", () => {
  const input = Array.from({ length: 10_000 }, (_, i): [number, number] => [9_999 - i, 10_000 - i]);
  eq(within(2000, "merging 10,000 intervals", () => merge(input)), [[0, 10_000]]);
});

await run();
