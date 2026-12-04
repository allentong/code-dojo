from dojo import check, eq, run_tests, test, within
from solution import bundles, orderings, split_phrase


def check_strictly_increasing(lists: list[list[int]] | list[list[str]]) -> None:
    # Python compares lists element by element, and a proper prefix comes first.
    for i in range(1, len(lists)):
        check(lists[i - 1] < lists[i], f"entries {i - 1} and {i} are out of order or repeated")


def nothing_fits() -> None:
    eq(bundles([4, 6], 5), [], "odd budget, even prices")
    eq(bundles([7], 3), [], "every price is above the budget")


def bigger_menu() -> None:
    got = bundles([2, 3, 5, 7], 40)
    eq(len(got), 90, "number of bundles")
    eq(got[0], [2] * 20, "first bundle")
    eq(got[-1], [5, 7, 7, 7, 7, 7], "last bundle")
    for bundle in got:
        eq(sum(bundle), 40, f"total of {bundle}")
        check(bundle == sorted(bundle), f"{bundle} is not ascending")
    check_strictly_increasing(got)


def three_items() -> None:
    eq(
        orderings(["pizza", "noodles", "curry"]),
        [
            ["curry", "noodles", "pizza"],
            ["curry", "pizza", "noodles"],
            ["noodles", "curry", "pizza"],
            ["noodles", "pizza", "curry"],
            ["pizza", "curry", "noodles"],
            ["pizza", "noodles", "curry"],
        ],
    )


def prefixes() -> None:
    eq(
        orderings(["ab", "a", "b"]),
        [
            ["a", "ab", "b"],
            ["a", "b", "ab"],
            ["ab", "a", "b"],
            ["ab", "b", "a"],
            ["b", "a", "ab"],
            ["b", "ab", "a"],
        ],
    )


def seven_items() -> None:
    items = ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"]
    got = orderings(items)
    eq(len(got), 5040, "number of orderings")
    eq(got[0], ["dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"], "first")
    eq(got[-1], ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"], "last")
    check_strictly_increasing(got)
    eq(items, ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"], "the input is unchanged")


def words_can_repeat() -> None:
    eq(split_phrase("noodlesnoodles", ["noodles"]), ["noodles noodles"])
    eq(split_phrase("aaaa", ["a", "aa"]), ["a a a a", "a a aa", "a aa a", "aa a a", "aa aa"])


def no_way_to_split() -> None:
    eq(split_phrase("catsandog", ["cat", "cats", "and", "sand", "dog"]), [])
    eq(split_phrase("pizza", []), [], "empty dictionary")


def many_ways() -> None:
    got = split_phrase("a" * 20, ["a", "aa"])
    eq(len(got), 10_946, "number of splits")
    eq(got[0], " ".join(["a"] * 20), "first")
    eq(got[-1], " ".join(["aa"] * 10), "last")


def no_answer_in_time() -> None:
    text = "a" * 40 + "b"
    got = within(1000, "splitting 40 a's and a b", lambda: split_phrase(text, ["a", "aa", "aaa", "aaaa"]))
    eq(got, [])


test("bundles: budget 0 is one empty bundle", lambda: eq(bundles([3, 5], 0), [[]]))
test("bundles: nothing fits", nothing_fits)
test("bundles: a single price", lambda: eq(bundles([3], 9), [[3, 3, 3]]))
test("bundles: the classic example", lambda: eq(bundles([2, 3, 6, 7], 7), [[2, 2, 3], [7]]))
test("bundles: prices in any order", lambda: eq(bundles([5, 2, 3], 8), [[2, 2, 2, 2], [2, 3, 3], [3, 5]]))
test("bundles: lexicographic order", lambda: eq(bundles([1, 2, 3], 4), [[1, 1, 1, 1], [1, 1, 2], [1, 3], [2, 2]]))
test("bundles: a bigger menu", bigger_menu)
test("orderings: no items", lambda: eq(orderings([]), [[]]))
test("orderings: one item", lambda: eq(orderings(["pizza"]), [["pizza"]]))
test("orderings: three items in lexicographic order", three_items)
test("orderings: items that are prefixes of each other", prefixes)
test("orderings: seven items", seven_items)
test("split: a single word", lambda: eq(split_phrase("pizza", ["pizza", "pie"]), ["pizza"]))
test(
    "split: two ways",
    lambda: eq(split_phrase("catsanddog", ["cat", "cats", "and", "sand", "dog"]), ["cat sand dog", "cats and dog"]),
)
test(
    "split: results are sorted",
    lambda: eq(
        split_phrase("pineapplepenapple", ["apple", "pen", "applepen", "pine", "pineapple"]),
        ["pine apple pen apple", "pine applepen apple", "pineapple pen apple"],
    ),
)
test("split: words can repeat", words_can_repeat)
test("split: no way to split", no_way_to_split)
test("split: 10,946 ways", many_ways)
test("split: 40 a's and a b, no answer, within 1 s", no_answer_in_time)

run_tests()
