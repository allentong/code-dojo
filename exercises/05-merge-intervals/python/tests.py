from dojo import eq, run_tests, test, within
from solution import merge


def input_not_modified() -> None:
    intervals = [(8, 9), (1, 3), (2, 4)]
    before = list(intervals)
    merge(intervals)
    eq(intervals, before)


def many_touching() -> None:
    intervals = [(9_999 - i, 10_000 - i) for i in range(10_000)]
    eq(within(200, "merging 10,000 intervals", lambda: merge(intervals)), [(0, 10_000)])


test("no intervals", lambda: eq(merge([]), []))
test("a single interval", lambda: eq(merge([(1, 3)]), [(1, 3)]))
test(
    "overlapping intervals merge",
    lambda: eq(merge([(1, 3), (2, 6), (8, 10), (15, 18)]), [(1, 6), (8, 10), (15, 18)]),
)
test("touching intervals merge", lambda: eq(merge([(1, 4), (4, 5)]), [(1, 5)]))
test("a gap keeps intervals apart", lambda: eq(merge([(1, 2), (3, 4)]), [(1, 2), (3, 4)]))
test("contained intervals disappear", lambda: eq(merge([(1, 10), (2, 3), (4, 5)]), [(1, 10)]))
test("unsorted input", lambda: eq(merge([(8, 9), (1, 3), (2, 4), (6, 7)]), [(1, 4), (6, 7), (8, 9)]))
test("duplicate intervals", lambda: eq(merge([(2, 3), (2, 3)]), [(2, 3)]))
test("negative and zero-width intervals", lambda: eq(merge([(-5, -1), (-1, -1), (0, 0)]), [(-5, -1), (0, 0)]))
test("a chain of touching intervals", lambda: eq(merge([(1, 2), (2, 3), (3, 4), (4, 5)]), [(1, 5)]))
test("the input is not modified", input_not_modified)
test("10,000 touching intervals in reverse order merge into one", many_touching)

run_tests()
