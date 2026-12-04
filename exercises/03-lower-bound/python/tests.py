from dojo import eq, run_tests, test, within
from solution import lower_bound

sample = [1, 3, 3, 3, 7, 9]


def single_element() -> None:
    eq(lower_bound([5], 4), 0, "target 4")
    eq(lower_bound([5], 5), 0, "target 5")
    eq(lower_bound([5], 6), 1, "target 6")


def between_elements() -> None:
    eq(lower_bound(sample, 4), 4, "target 4")
    eq(lower_bound(sample, 8), 5, "target 8")
    eq(lower_bound(sample, 10), 6, "target 10")


def all_equal() -> None:
    xs = [2, 2, 2, 2]
    eq(lower_bound(xs, 1), 0, "target 1")
    eq(lower_bound(xs, 2), 0, "target 2")
    eq(lower_bound(xs, 3), 4, "target 3")


def negative_numbers() -> None:
    xs = [-10, -5, 0, 5, 10]
    eq(lower_bound(xs, -7), 1, "target -7")
    eq(lower_bound(xs, -10), 0, "target -10")
    eq(lower_bound(xs, 11), 5, "target 11")


def every_target() -> None:
    xs = [2 * i for i in range(10)]
    for t in range(-1, 21):
        eq(lower_bound(xs, t), (t + 1) // 2, f"target {t}")


def many_queries() -> None:
    xs = list(range(0, 2_000_000, 2))
    queries = [(j * 7919) % 2_000_001 for j in range(50_000)]
    results = within(1000, "50,000 lookups", lambda: [lower_bound(xs, q) for q in queries])
    for q, result in zip(queries, results):
        if result != (q + 1) // 2:
            eq(result, (q + 1) // 2, f"target {q}")


test("empty array returns 0", lambda: eq(lower_bound([], 5), 0))
test("single element", single_element)
test("target below every element returns 0", lambda: eq(lower_bound(sample, 0), 0))
test("target above every element returns the length", lambda: eq(lower_bound([2, 4, 6], 7), 3))
test("duplicates return the first match", lambda: eq(lower_bound(sample, 3), 1))
test("target between elements", between_elements)
test("all elements equal", all_equal)
test("negative numbers", negative_numbers)
test("every target from -1 to 20 on even numbers", every_target)
test("50,000 queries on 1,000,000 elements within 1 second", many_queries)

run_tests()
