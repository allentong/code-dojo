from dojo import eq, expect_raises, run_tests, test
from solution import CycleError, build_order


def blocked(tasks: list[str], deps: list[tuple[str, str]]) -> list[str]:
    """Runs build_order, expects a CycleError and returns its blocked tasks."""
    err = expect_raises(CycleError, lambda: build_order(tasks, deps))
    assert isinstance(err, CycleError)
    return err.blocked


def long_chain() -> None:
    names = [f"t{i:04d}" for i in range(1000)]
    deps = [(names[i], names[i + 1]) for i in range(999)]
    deps.reverse()
    eq(build_order(names[::-1], deps), names)


test("no tasks", lambda: eq(build_order([], []), []))
test("without dependencies the order is alphabetical", lambda: eq(build_order(["c", "a", "b"], []), ["a", "b", "c"]))
test(
    "a chain runs in dependency order",
    lambda: eq(build_order(["c", "b", "a"], [("c", "b"), ("b", "a")]), ["c", "b", "a"]),
)
test(
    "diamond",
    lambda: eq(
        build_order(["d", "c", "b", "a"], [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")]),
        ["a", "b", "c", "d"],
    ),
)
test("the smallest ready task goes first", lambda: eq(build_order(["c", "b", "a"], [("c", "a")]), ["b", "c", "a"]))
test(
    "tasks become ready as their prerequisites finish",
    lambda: eq(build_order(["x", "y", "a", "b"], [("y", "a"), ("x", "b")]), ["x", "b", "y", "a"]),
)
test("a two-task cycle blocks both", lambda: eq(blocked(["a", "b"], [("a", "b"), ("b", "a")]), ["a", "b"]))
test("a task that depends on itself is blocked", lambda: eq(blocked(["a", "b"], [("a", "a")]), ["a"]))
test(
    "a cycle also blocks the tasks downstream of it",
    lambda: eq(blocked(["a", "b", "c", "d"], [("a", "b"), ("b", "c"), ("c", "b"), ("c", "d")]), ["b", "c", "d"]),
)
test("duplicate dependencies are harmless", lambda: eq(build_order(["a", "b"], [("a", "b"), ("a", "b")]), ["a", "b"]))
test("a 1,000-task chain with its dependencies listed in reverse", long_chain)

run_tests()
