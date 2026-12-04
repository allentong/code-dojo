import { check, eq, run, test, within } from "./dojo.js";
import { bundles, orderings, splitPhrase } from "./solution.js";

// Compares two lists element by element; a proper prefix comes first.
function compareLists<T>(a: readonly T[], b: readonly T[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return a.length - b.length;
}

function checkStrictlyIncreasing<T>(lists: readonly T[][]): void {
  for (let i = 1; i < lists.length; i++) {
    check(compareLists(lists[i - 1], lists[i]) < 0, `entries ${i - 1} and ${i} are out of order or repeated`);
  }
}

test("bundles: budget 0 is one empty bundle", () => eq(bundles([3, 5], 0), [[]]));
test("bundles: nothing fits", () => {
  eq(bundles([4, 6], 5), [], "odd budget, even prices");
  eq(bundles([7], 3), [], "every price is above the budget");
});
test("bundles: a single price", () => eq(bundles([3], 9), [[3, 3, 3]]));
test("bundles: the classic example", () => eq(bundles([2, 3, 6, 7], 7), [[2, 2, 3], [7]]));
test("bundles: prices in any order", () => eq(bundles([5, 2, 3], 8), [[2, 2, 2, 2], [2, 3, 3], [3, 5]]));
test("bundles: lexicographic order", () => eq(bundles([1, 2, 3], 4), [[1, 1, 1, 1], [1, 1, 2], [1, 3], [2, 2]]));
test("bundles: a bigger menu", () => {
  const got = bundles([2, 3, 5, 7], 40);
  eq(got.length, 90, "number of bundles");
  eq(got[0], new Array(20).fill(2), "first bundle");
  eq(got[got.length - 1], [5, 7, 7, 7, 7, 7], "last bundle");
  for (const bundle of got) {
    eq(bundle.reduce((a, b) => a + b, 0), 40, `total of ${JSON.stringify(bundle)}`);
    check(bundle.every((p, i) => i === 0 || bundle[i - 1] <= p), `${JSON.stringify(bundle)} is not ascending`);
  }
  checkStrictlyIncreasing(got);
});
test("orderings: no items", () => eq(orderings([]), [[]]));
test("orderings: one item", () => eq(orderings(["pizza"]), [["pizza"]]));
test("orderings: three items in lexicographic order", () => {
  eq(orderings(["pizza", "noodles", "curry"]), [
    ["curry", "noodles", "pizza"],
    ["curry", "pizza", "noodles"],
    ["noodles", "curry", "pizza"],
    ["noodles", "pizza", "curry"],
    ["pizza", "curry", "noodles"],
    ["pizza", "noodles", "curry"],
  ]);
});
test("orderings: items that are prefixes of each other", () => {
  eq(orderings(["ab", "a", "b"]), [
    ["a", "ab", "b"],
    ["a", "b", "ab"],
    ["ab", "a", "b"],
    ["ab", "b", "a"],
    ["b", "a", "ab"],
    ["b", "ab", "a"],
  ]);
});
test("orderings: seven items", () => {
  const items = ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"];
  const got = orderings(items);
  eq(got.length, 5040, "number of orderings");
  eq(got[0], ["dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"], "first");
  eq(got[got.length - 1], ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"], "last");
  checkStrictlyIncreasing(got);
  eq(items, ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"], "the input is unchanged");
});
test("split: a single word", () => eq(splitPhrase("pizza", ["pizza", "pie"]), ["pizza"]));
test("split: two ways", () => {
  eq(splitPhrase("catsanddog", ["cat", "cats", "and", "sand", "dog"]), ["cat sand dog", "cats and dog"]);
});
test("split: results are sorted", () => {
  eq(splitPhrase("pineapplepenapple", ["apple", "pen", "applepen", "pine", "pineapple"]), [
    "pine apple pen apple",
    "pine applepen apple",
    "pineapple pen apple",
  ]);
});
test("split: words can repeat", () => {
  eq(splitPhrase("noodlesnoodles", ["noodles"]), ["noodles noodles"]);
  eq(splitPhrase("aaaa", ["a", "aa"]), ["a a a a", "a a aa", "a aa a", "aa a a", "aa aa"]);
});
test("split: no way to split", () => {
  eq(splitPhrase("catsandog", ["cat", "cats", "and", "sand", "dog"]), []);
  eq(splitPhrase("pizza", []), [], "empty dictionary");
});
test("split: 10,946 ways", () => {
  const got = splitPhrase("a".repeat(20), ["a", "aa"]);
  eq(got.length, 10_946, "number of splits");
  eq(got[0], new Array(20).fill("a").join(" "), "first");
  eq(got[got.length - 1], new Array(10).fill("aa").join(" "), "last");
});
test("split: 40 a's and a b, no answer, within 1 s", () => {
  const text = "a".repeat(40) + "b";
  eq(within(1000, "splitting 40 a's and a b", () => splitPhrase(text, ["a", "aa", "aaa", "aaaa"])), []);
});

await run();
