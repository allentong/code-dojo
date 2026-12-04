from dojo import eq, run_tests, test, within
from solution import RateLimiter, busiest_window, longest_unique_run

EPOCH = 1_700_000_000_000


def decide(limiter: RateLimiter, user: str, times: list[int]) -> list[bool]:
    """Sends one user's requests in order and returns each decision."""
    return [limiter.allow(user, now) for now in times]


def classic_examples() -> None:
    eq(longest_unique_run("abcabcbb"), 3, "abcabcbb")
    eq(longest_unique_run("pwwkew"), 3, "pwwkew")


def repeat_before_window() -> None:
    eq(longest_unique_run("abba"), 2, "abba")
    eq(longest_unique_run("tmmzuxt"), 5, "tmmzuxt")


def punctuation() -> None:
    eq(longest_unique_run("ab, cd!"), 7, "ab, cd!")
    eq(longest_unique_run("hi there"), 6, "hi there")


def case_matters() -> None:
    eq(longest_unique_run("aA"), 2, "aA")
    eq(longest_unique_run("abcABCabc"), 6, "abcABCabc")


def end_excluded() -> None:
    eq(busiest_window([0, 1000], 1000), 1, "[0, 1000]")
    eq(busiest_window([0, 999], 1000), 2, "[0, 999]")


def repeated_timestamps() -> None:
    eq(busiest_window([7, 7, 7, 7], 1), 4, "[7, 7, 7, 7]")
    eq(busiest_window([1, 1, 2, 2, 2, 3], 1), 3, "[1, 1, 2, 2, 2, 3]")


def busiest_in_middle() -> None:
    ts = [0, 10, 500, 510, 520, 530, 2000]
    eq(busiest_window(ts, 100), 4, "window_ms 100")
    eq(busiest_window(ts, 30), 3, "window_ms 30")


def users_independent() -> None:
    limiter = RateLimiter(1, 1000)
    eq(limiter.allow("ada", 0), True, "ada at 0")
    eq(limiter.allow("grace", 0), True, "grace at 0")
    eq(limiter.allow("ada", 1), False, "ada at 1")
    eq(limiter.allow("linus", 1), True, "linus at 1")
    eq(limiter.allow("grace", 2), False, "grace at 2")


def separate_limiters() -> None:
    first = RateLimiter(1, 1000)
    second = RateLimiter(1, 1000)
    eq(first.allow("ada", 0), True, "first limiter at 0")
    eq(second.allow("ada", 0), True, "second limiter at 0")
    eq(first.allow("ada", 1), False, "first limiter at 1")


def long_string() -> str:
    """A cycle of 90 characters, with 3 and then 2 other characters planted."""
    codes = [37 + i % 90 for i in range(1_000_000)]
    codes[300_000:300_003] = [32, 33, 34]
    codes[700_000:700_002] = [35, 36]
    return "".join(map(chr, codes))


def large_unique_run() -> None:
    s = long_string()
    eq(within(1000, "longest_unique_run on 1,000,000 characters", lambda: longest_unique_run(s)), 93)


def many_timestamps() -> list[int]:
    timestamps = []
    state = 1
    t = EPOCH
    for _ in range(1_000_000):
        timestamps.append(t)
        state = state * 48_271 % 2_147_483_647
        t += state % 7
    return timestamps


def large_busiest_window() -> None:
    timestamps = many_timestamps()
    got = within(1000, "busiest_window on 1,000,000 timestamps", lambda: busiest_window(timestamps, 60_000))
    eq(got, 20_270)


def large_limiter() -> None:
    names = [f"u{k}" for k in range(20_000)]
    limiter = RateLimiter(500, 1000)
    counts = [0, 0]  # all calls, calls from the busy user

    def calls() -> None:
        for i in range(300_000):
            # Two of every three calls are from one busy user; the rest spread over 20,000 users.
            hot = i % 3 != 0
            if limiter.allow("hot" if hot else names[i * 7919 % 20_000], i):
                counts[0] += 1
                if hot:
                    counts[1] += 1

    within(1000, "300,000 calls", calls)
    eq(counts[0], 250_000, "allowed calls")
    eq(counts[1], 150_000, "allowed calls from the busy user")


test("unique run: empty string", lambda: eq(longest_unique_run(""), 0))
test("unique run: one character", lambda: eq(longest_unique_run("a"), 1))
test("unique run: all the same character", lambda: eq(longest_unique_run("bbbbb"), 1))
test("unique run: classic examples", classic_examples)
test("unique run: the whole string", lambda: eq(longest_unique_run("abcdef"), 6))
test("unique run: a repeat from before the window doesn't shrink it", repeat_before_window)
test("unique run: spaces and punctuation are characters", punctuation)
test("unique run: case matters", case_matters)

test("busiest window: no timestamps", lambda: eq(busiest_window([], 1000), 0))
test("busiest window: one timestamp", lambda: eq(busiest_window([5], 10), 1))
test("busiest window: everything in one window", lambda: eq(busiest_window([0, 100, 200, 300], 1000), 4))
test("busiest window: the end of the window is excluded", end_excluded)
test("busiest window: repeated timestamps", repeated_timestamps)
test("busiest window: the busiest stretch is in the middle", busiest_in_middle)
test(
    "busiest window: epoch milliseconds",
    lambda: eq(busiest_window([EPOCH, EPOCH + 500, EPOCH + 1000, EPOCH + 1200], 1000), 3),
)
test("busiest window: a burst after a quiet stretch", lambda: eq(busiest_window([0, 5000, 5001, 5002, 9000], 10), 3))

test(
    "limiter: allows up to the limit",
    lambda: eq(decide(RateLimiter(3, 1000), "ada", [0, 1, 2, 3]), [True, True, True, False]),
)
test(
    "limiter: the oldest request leaves the window",
    lambda: eq(
        decide(RateLimiter(2, 1000), "ada", [0, 500, 999, 1000, 1001, 1500]),
        [True, True, False, True, False, True],
    ),
)
test(
    "limiter: denied requests don't count",
    lambda: eq(
        decide(RateLimiter(1, 100), "ada", [0, 50, 99, 100, 150, 199, 200]),
        [True, False, False, True, False, False, True],
    ),
)
test("limiter: users are independent", users_independent)
test(
    "limiter: several calls at the same time",
    lambda: eq(
        decide(RateLimiter(2, 10), "ada", [5, 5, 5, 14, 15, 15, 15]),
        [True, True, False, False, True, True, False],
    ),
)
test(
    "limiter: a 1 ms window",
    lambda: eq(decide(RateLimiter(1, 1), "ada", [0, 0, 1, 1, 2]), [True, False, True, False, True]),
)
test(
    "limiter: a long idle gap clears everything",
    lambda: eq(
        decide(RateLimiter(3, 1000), "ada", [0, 1, 2, 3, 1_000_000, 1_000_000, 1_000_000, 1_000_000]),
        [True, True, True, False, True, True, True, False],
    ),
)
test(
    "limiter: epoch milliseconds",
    lambda: eq(
        decide(
            RateLimiter(2, 60_000),
            "ada",
            [EPOCH, EPOCH + 1, EPOCH + 2, EPOCH + 60_000, EPOCH + 60_001, EPOCH + 60_002],
        ),
        [True, True, False, True, True, False],
    ),
)
test("limiter: separate limiters keep separate state", separate_limiters)

test("unique run: large input", large_unique_run)
test("busiest window: large input", large_busiest_window)
test("limiter: large workload with one busy user", large_limiter)

run_tests()
