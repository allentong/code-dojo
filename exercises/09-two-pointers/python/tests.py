from dojo import eq, run_tests, test, within
from solution import count_pairs_at_most, reconcile


def one_list_empty() -> None:
    eq(reconcile([1, 2, 3], []), ([1, 2, 3], []))
    eq(reconcile([], [4, 5]), ([], [4, 5]))


def leftovers() -> None:
    eq(reconcile([10, 20, 30, 40, 50], [20]), ([10, 30, 40, 50], []))
    eq(reconcile([5], [1, 2, 3, 5, 8, 13]), ([], [1, 2, 3, 8, 13]))


def disjoint_ranges() -> None:
    eq(reconcile([1, 2, 3], [7, 8, 9]), ([1, 2, 3], [7, 8, 9]))
    eq(reconcile([7, 8, 9], [1, 2, 3]), ([7, 8, 9], [1, 2, 3]))


def single_ids() -> None:
    eq(reconcile([4], [4]), ([], []))
    eq(reconcile([4], [5]), ([4], [5]))


test("reconcile: both lists empty", lambda: eq(reconcile([], []), ([], [])))
test("reconcile: one list empty", one_list_empty)
test("reconcile: identical lists", lambda: eq(reconcile([2, 4, 6], [2, 4, 6]), ([], [])))
test("reconcile: interleaved ids", lambda: eq(reconcile([1, 3, 5, 7], [2, 3, 6, 7, 9]), ([1, 5], [2, 6, 9])))
test("reconcile: leftovers after one list runs out", leftovers)
test("reconcile: disjoint ranges", disjoint_ranges)
test("reconcile: single ids", single_ids)


def fewer_than_two() -> None:
    eq(count_pairs_at_most([], 100), 0)
    eq(count_pairs_at_most([5], 100), 0)


def repeated_amounts() -> None:
    eq(count_pairs_at_most([2, 2, 2, 2], 4), 6, "limit 4")
    eq(count_pairs_at_most([2, 2, 2, 2], 3), 0, "limit 3")


def negative_amounts() -> None:
    amounts = [-5, -2, 0, 3, 7]
    eq(count_pairs_at_most(amounts, 1), 5, "limit 1")
    eq(count_pairs_at_most(amounts, -7), 1, "limit -7")
    eq(count_pairs_at_most(amounts, -8), 0, "limit -8")


def never_with_itself() -> None:
    eq(count_pairs_at_most([1, 5], 2), 0, "[1, 5] limit 2")
    eq(count_pairs_at_most([3, 3], 6), 1, "[3, 3] limit 6")


def sum_equal_to_limit() -> None:
    eq(count_pairs_at_most([-3, 3], 0), 1, "limit 0")
    eq(count_pairs_at_most([-3, 3], -1), 0, "limit -1")


test("pairs: fewer than two amounts", fewer_than_two)
test("pairs: small example", lambda: eq(count_pairs_at_most([1, 2, 3, 4, 5], 6), 6))
test("pairs: every pair fits", lambda: eq(count_pairs_at_most([1, 2, 3, 4], 100), 6))
test("pairs: no pair fits", lambda: eq(count_pairs_at_most([10, 20, 30], 15), 0))
test("pairs: repeated amounts count by index", repeated_amounts)
test("pairs: negative amounts", negative_amounts)
test("pairs: an amount is never paired with itself", never_with_itself)
test("pairs: a sum equal to the limit counts", sum_equal_to_limit)


def large_reconcile() -> None:
    n = 1_000_000
    a = [2 * i for i in range(n)]
    b = [3 * i for i in range(n)]
    only_in_a = [x for x in a if x % 3 != 0]
    only_in_b = [x for x in b if x % 2 != 0 or x >= 2 * n]
    got_a, got_b = within(1000, "reconcile on 1,000,000 ids each", lambda: reconcile(a, b))
    eq(len(got_a), len(only_in_a), "len(only_in_a)")
    eq(len(got_b), len(only_in_b), "len(only_in_b)")
    eq((got_a, got_b), (only_in_a, only_in_b))


def large_pairs() -> None:
    # -50,000 to 49,999, each twice.
    amounts = [i // 2 - 50_000 for i in range(200_000)]
    count = within(1000, "count_pairs_at_most on 200,000 amounts", lambda: count_pairs_at_most(amounts, 10))
    eq(count, 10_002_249_862)


test("reconcile: large lists in one pass", large_reconcile)
test("pairs: large input, more than 2^31 pairs", large_pairs)

run_tests()
