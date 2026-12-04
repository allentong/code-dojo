from dojo import eq, run_tests, test, within
from solution import Flows, count_periods_with_net, longest_break_even


def lcg_step(state: int) -> int:
    return state * 48271 % 2147483647


def random_ints(n: int, seed: int, lo: int, hi: int) -> list[int]:
    """n seeded pseudo-random integers in [lo, hi], the same in every language."""
    out = []
    state = seed
    for _ in range(n):
        state = lcg_step(state)
        out.append(lo + state % (hi - lo + 1))
    return out


def bounded_walk(n: int, seed: int) -> list[int]:
    """Amounts that move the balance between the levels 0, 100, ..., 600, so
    many periods net to 0 and the counts pass 2^31."""
    out = []
    state = seed
    level = 0
    for _ in range(n):
        state = lcg_step(state)
        next_level = state % 7 * 100
        out.append(next_level - level)
        level = next_level
    return out


def brute_count(amounts: list[int], k: int) -> int:
    count = 0
    for i in range(len(amounts)):
        total = 0
        for amount in amounts[i:]:
            total += amount
            if total == k:
                count += 1
    return count


def brute_longest(amounts: list[int]) -> int:
    best = 0
    for i in range(len(amounts)):
        total = 0
        for j in range(i, len(amounts)):
            total += amounts[j]
            if total == 0:
                best = max(best, j - i + 1)
    return best


def random_ledgers() -> list[list[int]]:
    return [[amount * 100 for amount in random_ints(300, seed, -3, 3)] for seed in (3, 4, 5)]


def net_example() -> None:
    flows = Flows([500, -200, 300, -1000, 250])
    eq(flows.net(0, 5), -150, "net(0, 5)")
    eq(flows.net(1, 3), 100, "net(1, 3)")
    eq(flows.net(0, 1), 500, "net(0, 1)")
    eq(flows.net(4, 5), 250, "net(4, 5)")


def net_empty_ranges() -> None:
    flows = Flows([500, -200, 300])
    for i in range(4):
        eq(flows.net(i, i), 0, f"net({i}, {i})")


def net_single_day() -> None:
    flows = Flows([-750])
    eq(flows.net(0, 1), -750, "net(0, 1)")
    eq(flows.net(1, 1), 0, "net(1, 1)")


def net_past_2_31() -> None:
    flows = Flows([2_000_000_000, 2_000_000_000, 2_000_000_000, -1])
    eq(flows.net(0, 3), 6_000_000_000, "net(0, 3)")
    eq(flows.net(1, 4), 3_999_999_999, "net(1, 4)")


def net_timing() -> None:
    n = 100_000
    amounts = random_ints(n, 5, -10_000, 10_000)
    # The same queries as the other languages, drawn before the clock starts.
    starts, stops = [], []
    state = 99
    for _ in range(1_000_000):
        state = lcg_step(state)
        a = state % (n + 1)
        state = lcg_step(state)
        b = state % (n + 1)
        starts.append(min(a, b))
        stops.append(max(a, b))

    def build_and_query() -> int:
        flows = Flows(amounts)
        return sum(map(flows.net, starts, stops))

    total = within(2000, "building and 1,000,000 queries", build_and_query)
    eq(total, -419_009_883_658, "sum of all answers")


test("net: example from the prompt", net_example)
test("net: empty ranges are 0", net_empty_ranges)
test("net: empty ledger", lambda: eq(Flows([]).net(0, 0), 0))
test("net: single day", net_single_day)
test("net: totals past 2^31", net_past_2_31)
test("net: 1,000,000 queries on 100,000 days within 2 s", net_timing)


def periods_one_day() -> None:
    eq(count_periods_with_net([500], 500), 1, "k = 500")
    eq(count_periods_with_net([500], 0), 0, "k = 0")


def periods_brute_force() -> None:
    for i, amounts in enumerate(random_ledgers()):
        for k in (0, 100, -200, 700):
            eq(count_periods_with_net(amounts, k), brute_count(amounts, k), f"ledger {i}, k = {k}")


def periods_timing() -> None:
    walk = bounded_walk(200_000, 7)
    drift = random_ints(200_000, 13, -500, 1000)
    counts = within(
        2000,
        "three counts over 200,000 days",
        lambda: [
            count_periods_with_net(walk, 0),
            count_periods_with_net(walk, 300),
            count_periods_with_net(drift, 1500),
        ],
    )
    eq(counts[0], 2_857_086_211, "bounded walk, k = 0")
    eq(counts[1], 1_634_301_110, "bounded walk, k = 300")
    eq(counts[2], 829, "random amounts, k = 1500")


test("periods with net: example from the prompt", lambda: eq(count_periods_with_net([100, -100, 100, -100], 0), 4))
test("periods with net: no days", lambda: eq(count_periods_with_net([], 0), 0))
test("periods with net: one day", periods_one_day)
test(
    "periods with net: periods that start on day 0",
    lambda: eq(count_periods_with_net([300, 200, -500, 500], 500), 3),
)
test("periods with net: negative amounts", lambda: eq(count_periods_with_net([100, -100, 100], 100), 3))
test("periods with net: negative target", lambda: eq(count_periods_with_net([-100, -200, 300, -300], -300), 3))
test("periods with net: every run of zero days counts", lambda: eq(count_periods_with_net([0, 0, 0, 0], 0), 10))
test("periods with net: matches brute force on random ledgers", periods_brute_force)
test("periods with net: 200,000 days within 2 s", periods_timing)


def break_even_one_zero_day() -> None:
    eq(longest_break_even([0]), 1, "[0]")
    eq(longest_break_even([100, 0, 100]), 1, "[100, 0, 100]")


def break_even_brute_force() -> None:
    for i, amounts in enumerate(random_ledgers()):
        eq(longest_break_even(amounts), brute_longest(amounts), f"ledger {i}")


def break_even_timing() -> None:
    drift = random_ints(200_000, 17, -1000, 1200)
    walk = bounded_walk(200_000, 7)
    lengths = within(
        2000,
        "two ledgers of 200,000 days",
        lambda: [longest_break_even(drift), longest_break_even(walk)],
    )
    eq(lengths[0], 531, "random amounts")
    eq(lengths[1], 199_997, "bounded walk")


test("break-even: example from the prompt", lambda: eq(longest_break_even([300, -100, -200, 500, -500, 100]), 5))
test("break-even: no days", lambda: eq(longest_break_even([]), 0))
test("break-even: no run sums to 0", lambda: eq(longest_break_even([100, 200]), 0))
test("break-even: one zero day", break_even_one_zero_day)
test("break-even: the whole ledger", lambda: eq(longest_break_even([100, -100]), 2))
test("break-even: a run in the middle", lambda: eq(longest_break_even([500, 100, -100, 200, -200]), 4))
test("break-even: keeps the earliest start", lambda: eq(longest_break_even([100, -100, 100, -100]), 4))
test("break-even: matches brute force on random ledgers", break_even_brute_force)
test("break-even: 200,000 days within 2 s", break_even_timing)

run_tests()
