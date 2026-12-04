from collections.abc import Callable

from dojo import eq, run_tests, test, within
from solution import days_until_higher, largest_rectangle, rolling_max


def random_ints(n: int, seed: int, lo: int, hi: int) -> list[int]:
    """n seeded pseudo-random integers in [lo, hi], the same in every language."""
    out = []
    state = seed
    for _ in range(n):
        state = state * 48271 % 2147483647
        out.append(lo + state % (hi - lo + 1))
    return out


def valley(n: int) -> list[int]:
    """n values (n even) falling from n/2 to 1, then rising from 1 to n/2."""
    half = n // 2
    return list(range(half, 0, -1)) + list(range(1, half + 1))


def same_list(what: str, actual: list[int], expected: list[int]) -> None:
    """Reports the first differing index instead of printing a long list."""
    eq(type(actual), list, f"{what} type")
    eq(len(actual), len(expected), f"{what} length")
    for i, (a, e) in enumerate(zip(actual, expected)):
        if a != e:
            eq(a, e, f"{what}[{i}]")


def brute_days(prices: list[int]) -> list[int]:
    return [
        next((j - i for j in range(i + 1, len(prices)) if prices[j] > p), 0)
        for i, p in enumerate(prices)
    ]


def brute_rolling_max(values: list[int], k: int) -> list[int]:
    return [max(values[i : i + k]) for i in range(len(values) - k + 1)]


def brute_rectangle(heights: list[int]) -> int:
    best = 0
    for i in range(len(heights)):
        low = heights[i]
        for j in range(i, len(heights)):
            low = min(low, heights[j])
            best = max(best, low * (j - i + 1))
    return best


def check_days(prices: list[int], expected: list[int], label: str | None = None) -> Callable[[], None]:
    return lambda: eq(days_until_higher(prices), expected, label)


test("days until higher: example from the prompt", check_days([73, 74, 75, 71, 69, 72, 76, 73], [1, 1, 4, 2, 1, 1, 0, 0]))
test("days until higher: no days", check_days([], []))
test("days until higher: one day", check_days([5], [0]))


def equal_prices() -> None:
    eq(days_until_higher([3, 3, 3]), [0, 0, 0], "[3, 3, 3]")
    eq(days_until_higher([3, 3, 4]), [2, 1, 0], "[3, 3, 4]")


test("days until higher: an equal price is not higher", equal_prices)
test("days until higher: falling prices all wait for the last day", check_days([5, 4, 3, 2, 1, 6], [5, 4, 3, 2, 1, 0]))
test("days until higher: rising prices wait one day each", check_days([1, 2, 3, 4], [1, 1, 1, 0]))


def days_brute_force() -> None:
    prices = random_ints(2000, 11, 1, 50)
    same_list("days", days_until_higher(prices), brute_days(prices))


def days_timing() -> None:
    n = 1_000_000
    half = n // 2
    prices = valley(n)
    expected = [0 if i in (0, n - 1) else n - 2 * i if i < half else 1 for i in range(n)]
    got = within(2000, "1,000,000 days", lambda: days_until_higher(prices))
    same_list("days", got, expected)


test("days until higher: matches brute force on 2,000 random prices", days_brute_force)
test("days until higher: 1,000,000 days within 2 s", days_timing)

test("rolling max: example from the prompt", lambda: eq(rolling_max([1, 3, -1, -3, 5, 3, 6, 7], 3), [3, 3, 5, 5, 6, 7]))
test("rolling max: a window of 1 returns the values", lambda: eq(rolling_max([4, -2, 7], 1), [4, -2, 7]))
test("rolling max: one window covers every value", lambda: eq(rolling_max([4, -2, 7, 1], 4), [7]))
test("rolling max: one value", lambda: eq(rolling_max([7], 1), [7]))


def repeated_values() -> None:
    eq(rolling_max([5, 5, 1, 1], 2), [5, 5, 1], "[5, 5, 1, 1], k = 2")
    eq(rolling_max([4, 4, 4, 2, 4], 3), [4, 4, 4], "[4, 4, 4, 2, 4], k = 3")


def rolling_brute_force() -> None:
    values = random_ints(2000, 23, -1000, 1000)
    for k in [1, 2, 3, 10, 100, 1999, 2000]:
        same_list(f"k = {k}", rolling_max(values, k), brute_rolling_max(values, k))


def rolling_timing() -> None:
    n, k = 1_000_000, 100_000
    values = valley(n)
    # In a valley the max of a window is at one of its two ends.
    expected = [max(values[i], values[i + k - 1]) for i in range(n - k + 1)]
    got = within(2000, "1,000,000 values", lambda: rolling_max(values, k))
    same_list("maxes", got, expected)


test("rolling max: repeated values", repeated_values)
test("rolling max: negative values", lambda: eq(rolling_max([-5, -2, -8, -1], 2), [-2, -2, -1]))
test("rolling max: matches brute force on 2,000 random values", rolling_brute_force)
test("rolling max: 1,000,000 values, window 100,000, within 2 s", rolling_timing)

test("largest rectangle: example from the prompt", lambda: eq(largest_rectangle([2, 1, 5, 6, 2, 3]), 10))
test("largest rectangle: no bars", lambda: eq(largest_rectangle([]), 0))
test("largest rectangle: one bar", lambda: eq(largest_rectangle([7]), 7))
test("largest rectangle: zero heights", lambda: eq(largest_rectangle([0, 0, 0]), 0))
test("largest rectangle: equal heights", lambda: eq(largest_rectangle([3, 3, 3, 3]), 12))


def rising_and_falling() -> None:
    eq(largest_rectangle([1, 2, 3, 4, 5]), 9, "rising")
    eq(largest_rectangle([5, 4, 3, 2, 1]), 9, "falling")
    eq(largest_rectangle([2, 4]), 4, "[2, 4]")


def rectangle_brute_force() -> None:
    heights = random_ints(500, 37, 0, 30)
    eq(largest_rectangle(heights), brute_rectangle(heights))


def rectangle_timing() -> None:
    heights = valley(1_000_000)
    eq(within(2000, "1,000,000 bars", lambda: largest_rectangle(heights)), 62_500_250_000)


test("largest rectangle: rising and falling bars", rising_and_falling)
test("largest rectangle: a zero bar splits the chart", lambda: eq(largest_rectangle([4, 4, 0, 3, 3, 3]), 9))
test("largest rectangle: area past 2^31", lambda: eq(largest_rectangle([2_000_000_000, 2_000_000_000]), 4_000_000_000))
test("largest rectangle: matches brute force on 500 random bars", rectangle_brute_force)
test("largest rectangle: 1,000,000 bars within 2 s", rectangle_timing)

run_tests()
