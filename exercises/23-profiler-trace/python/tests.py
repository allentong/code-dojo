from dojo import eq, run_tests, test, within
from solution import Event, Sample, folded, hottest, to_events


def s(ts: int, *stack: str) -> Sample:
    return Sample(ts, stack)


def start(ts: int, name: str) -> Event:
    return Event("start", ts, name)


def end(ts: int, name: str) -> Event:
    return Event("end", ts, name)


def big_profile(n: int) -> list[Sample]:
    """A random walk over call stacks: each sample pops 0 to 2 frames and pushes 0 to 2."""
    state = 1

    def next_value() -> int:
        nonlocal state
        state = state * 48271 % 2147483647
        return state

    stack = ["main"]
    samples = []
    ts = 0
    for _ in range(n):
        pops = next_value() % 3
        while pops > 0 and len(stack) > 1:
            stack.pop()
            pops -= 1
        pushes = next_value() % 3
        while pushes > 0 and len(stack) < 12:
            stack.append(f"fn{next_value() % 50}")
            pushes -= 1
        ts += 1 + next_value() % 20
        samples.append(Sample(ts, tuple(stack)))
    return samples


test("L1 no samples give no events", lambda: eq(to_events([]), []))
test(
    "L1 one sample starts and ends its frames",
    lambda: eq(to_events([s(5, "main", "a")]), [start(5, "main"), start(5, "a"), end(5, "a"), end(5, "main")]),
)
test(
    "L1 a deeper call starts only the new frame",
    lambda: eq(
        to_events([s(0, "main"), s(5, "main", "a"), s(9, "main")]),
        [start(0, "main"), start(5, "a"), end(9, "a"), end(9, "main")],
    ),
)
test(
    "L1 a sibling call ends one frame and starts the other",
    lambda: eq(
        to_events([s(0, "main", "a"), s(4, "main", "b")]),
        [start(0, "main"), start(0, "a"), end(4, "a"), start(4, "b"), end(4, "b"), end(4, "main")],
    ),
)
test(
    "L1 ends go innermost first, starts outermost first",
    lambda: eq(
        to_events([s(1, "main", "a", "b", "c"), s(2, "main", "x", "y")]),
        [
            start(1, "main"),
            start(1, "a"),
            start(1, "b"),
            start(1, "c"),
            end(2, "c"),
            end(2, "b"),
            end(2, "a"),
            start(2, "x"),
            start(2, "y"),
            end(2, "y"),
            end(2, "x"),
            end(2, "main"),
        ],
    ),
)
test(
    "L1 matching stops at the first different frame",
    lambda: eq(
        to_events([s(0, "main", "a", "c"), s(3, "main", "b", "c")]),
        [
            start(0, "main"),
            start(0, "a"),
            start(0, "c"),
            end(3, "c"),
            end(3, "a"),
            start(3, "b"),
            start(3, "c"),
            end(3, "c"),
            end(3, "b"),
            end(3, "main"),
        ],
    ),
)
test(
    "L1 the same name at another depth is a new frame",
    lambda: eq(
        to_events([s(0, "main", "a"), s(1, "a")]),
        [start(0, "main"), start(0, "a"), end(1, "a"), end(1, "main"), start(1, "a"), end(1, "a")],
    ),
)
test(
    "L1 recursion makes separate frames",
    lambda: eq(
        to_events([s(0, "main", "f"), s(2, "main", "f", "f"), s(4, "main", "f", "f", "f"), s(6, "main", "f")]),
        [
            start(0, "main"),
            start(0, "f"),
            start(2, "f"),
            start(4, "f"),
            end(6, "f"),
            end(6, "f"),
            end(6, "f"),
            end(6, "main"),
        ],
    ),
)
test(
    "L1 an empty stack ends every frame",
    lambda: eq(
        to_events([s(0, "main", "a"), s(3), s(7, "main")]),
        [start(0, "main"), start(0, "a"), end(3, "a"), end(3, "main"), start(7, "main"), end(7, "main")],
    ),
)
test(
    "L1 an unchanged stack adds no events",
    lambda: eq(to_events([s(0, "main"), s(1, "main"), s(2, "main")]), [start(0, "main"), end(2, "main")]),
)
test(
    "L1 a profile that ends idle has nothing left to end",
    lambda: eq(to_events([s(0, "main"), s(5)]), [start(0, "main"), end(5, "main")]),
)

test("L2 no samples give no lines", lambda: eq(folded([]), []))
test(
    "L2 counts samples with exactly the same stack",
    lambda: eq(
        folded([s(0, "main", "a"), s(1, "main"), s(2, "main", "a"), s(3, "main", "a", "b")]),
        ["main 1", "main;a 2", "main;a;b 1"],
    ),
)
test(
    "L2 lines are sorted by stack text",
    lambda: eq(
        folded([s(0, "main", "parse"), s(1, "main", "eval"), s(2, "main"), s(3, "main", "eval", "add")]),
        ["main 1", "main;eval 1", "main;eval;add 1", "main;parse 1"],
    ),
)
test(
    "L2 sorting uses character codes",
    lambda: eq(
        folded([s(0, "main", "zip"), s(1, "main", "Zip"), s(2, "main", "_init")]),
        ["main;Zip 1", "main;_init 1", "main;zip 1"],
    ),
)


def empty_stacks_left_out() -> None:
    eq(folded([s(0), s(1, "main"), s(2)]), ["main 1"])
    eq(folded([s(0), s(1)]), [])


test("L2 empty stacks are left out", empty_stacks_left_out)
test(
    "L2 the order of frames matters",
    lambda: eq(
        folded([s(0, "main", "a", "b"), s(1, "main", "b", "a"), s(2, "main", "a", "b")]),
        ["main;a;b 2", "main;b;a 1"],
    ),
)
test(
    "L2 recursive frames are all kept",
    lambda: eq(
        folded([s(0, "main", "f", "f"), s(1, "main", "f"), s(2, "main", "f", "f")]),
        ["main;f 1", "main;f;f 2"],
    ),
)

test("L3 no samples give no lines", lambda: eq(hottest([], 3), []))
test(
    "L3 a sample's time goes to its innermost frame",
    lambda: eq(hottest([s(0, "main", "a"), s(10, "main", "b"), s(15, "main", "a"), s(40, "main")], 5), ["a 35", "b 5"]),
)
test("L3 the last sample lasts zero", lambda: eq(hottest([s(0, "main"), s(7, "main", "z")], 5), ["main 7"]))
test(
    "L3 callers get only their own samples",
    lambda: eq(
        hottest([s(0, "main", "a", "b"), s(10, "main", "a"), s(30, "main"), s(31, "main")], 5),
        ["a 20", "b 10", "main 1"],
    ),
)
test(
    "L3 ties go to the name that sorts first",
    lambda: eq(
        hottest([s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")], 5),
        ["a 10", "b 10", "c 5"],
    ),
)


def at_most_k_lines() -> None:
    samples = [s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")]
    eq(hottest(samples, 2), ["a 10", "b 10"], "k = 2")
    eq(hottest(samples, 0), [], "k = 0")
    eq(hottest(samples, 100), ["a 10", "b 10", "c 5"], "k = 100")


test("L3 at most k lines", at_most_k_lines)
test(
    "L3 idle samples count for nobody",
    lambda: eq(hottest([s(0), s(100, "main"), s(130), s(1000, "main")], 5), ["main 30"]),
)
test(
    "L3 recursion counts each sample once",
    lambda: eq(hottest([s(0, "main", "f", "f"), s(4, "main", "f"), s(10, "main")], 5), ["f 10"]),
)
test(
    "L3 totals can pass 2^31",
    lambda: eq(
        hottest([s(0, "main", "load"), s(3_000_000_000, "main", "load"), s(6_000_000_000, "main")], 5),
        ["load 6000000000"],
    ),
)


def big_profile_all_levels() -> None:
    samples = big_profile(100_000)
    events, lines, top = within(
        2000,
        "to_events, folded and hottest",
        lambda: (to_events(samples), folded(samples), hottest(samples, 3)),
    )
    eq(len(events), 186_764, "number of events")
    eq(events[-1], end(samples[-1].ts, "main"), "last event")
    eq(len(lines), 63_917, "number of folded lines")
    eq([lines[0], lines[-1]], ["main 3692", "main;fn9;fn9;fn5 1"], "first and last folded lines")
    eq(top, ["main 39026", "fn29 21312", "fn14 21211"], "top 3")


test("100,000 samples through all three levels within 2 seconds", big_profile_all_levels)

run_tests()
