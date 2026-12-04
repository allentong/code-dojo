from dojo import eq, run_tests, test, within
from solution import Driver, LatencyTracker, LogEntry, k_closest, merge_streams

E = LogEntry
D = Driver


def medians(values: list[int]) -> list[float]:
    """Records each value in turn and returns the median after each one."""
    tracker = LatencyTracker()
    result = []
    for v in values:
        tracker.record(v)
        result.append(tracker.median())
    return result


def merge_no_streams() -> None:
    eq(merge_streams([]), [])


def merge_empty_streams() -> None:
    eq(merge_streams([[], [E(1, "a")], []]), [E(1, "a")])
    eq(merge_streams([[], []]), [])


def merge_two_streams() -> None:
    a = [E(1, "a1"), E(4, "a2"), E(9, "a3")]
    b = [E(2, "b1"), E(3, "b2"), E(10, "b3")]
    eq(merge_streams([a, b]), [E(1, "a1"), E(2, "b1"), E(3, "b2"), E(4, "a2"), E(9, "a3"), E(10, "b3")])


def merge_equal_timestamps() -> None:
    streams = [
        [E(1, "a1"), E(5, "a2"), E(5, "a3")],
        [E(5, "b1")],
        [E(2, "c1"), E(5, "c2")],
    ]
    eq(merge_streams(streams), [E(1, "a1"), E(2, "c1"), E(5, "a2"), E(5, "a3"), E(5, "b1"), E(5, "c2")])


def merge_64_bit() -> None:
    a = [E(1_700_000_000_000, "a1"), E(1_700_000_000_500, "a2")]
    b = [E(1_699_999_999_999, "b1"), E(1_700_000_000_250, "b2")]
    eq(
        merge_streams([a, b]),
        [E(1_699_999_999_999, "b1"), E(1_700_000_000_000, "a1"), E(1_700_000_000_250, "b2"), E(1_700_000_000_500, "a2")],
    )


def merge_many_streams() -> None:
    streams = [[E(j * 1000 + (s * 7919 + j * 104_729) % 1000, f"s{s}") for j in range(40)] for s in range(5000)]
    # A stable sort of all entries in stream order gives the expected merge.
    expected = sorted((e for stream in streams for e in stream), key=lambda e: e.timestamp_ms)
    merged = within(1000, "merging 200,000 entries", lambda: merge_streams(streams))
    eq(len(merged), 200_000, "length")
    bad = next((i for i, (got, want) in enumerate(zip(merged, expected)) if got != want), None)
    if bad is not None:
        eq(merged[bad], expected[bad], f"entry {bad}")


def median_large_values() -> None:
    eq(medians([2_000_000_000, 2_100_000_000, 0]), [2_000_000_000.0, 2_050_000_000.0, 2_000_000_000.0])
    eq(medians([0, 0]), [0.0, 0.0])


def median_many_records() -> None:
    tracker = LatencyTracker()

    def run() -> float:
        state = 1
        total = 0.0
        for _ in range(200_000):
            state = state * 48271 % 2147483647
            tracker.record(state % 100_000)
            total += tracker.median()
        return total

    eq(within(500, "200,000 records and medians", run), 10_002_450_897.5, "sum of the medians")


def closest_nearest_first() -> None:
    drivers = [D("ada", 1, 1), D("grace", 5, 5), D("linus", -2, 0), D("ken", 0, 3)]
    eq(k_closest(drivers, 0, 0, 2), ["ada", "linus"])
    eq(k_closest(drivers, 0, 0, 3), ["ada", "linus", "ken"])


def closest_ties() -> None:
    drivers = [D("noor", 0, 5), D("linus", 4, -3), D("grace", 5, 0), D("ada", 3, 4), D("alan", 1, -1)]
    eq(k_closest(drivers, 0, 0, 3), ["alan", "ada", "grace"])
    eq(k_closest(drivers, 0, 0, 5), ["alan", "ada", "grace", "linus", "noor"])


def closest_k_zero() -> None:
    eq(k_closest([D("ada", 0, 0)], 0, 0, 0), [])
    eq(k_closest([], 3, 4, 2), [])


def closest_away_from_origin() -> None:
    drivers = [D("grace", 0, 0), D("ken", -20, -3), D("ada", -10, 7), D("edsger", -5, 7), D("linus", -12, 10)]
    eq(k_closest(drivers, -10, 7, 4), ["ada", "linus", "edsger", "grace"])


def closest_64_bit() -> None:
    drivers = [
        D("ada", 31_000_000, -2_000_000),
        D("grace", 1_000_000, 27_000_000),
        D("linus", -20_000_000, -20_000_000),
        D("ken", 25_000_000, 15_000_000),
    ]
    eq(k_closest(drivers, 1_000_000, -2_000_000, 3), ["linus", "grace", "ken"])


test("merge: no streams", merge_no_streams)
test("merge: empty streams are skipped", merge_empty_streams)
test("merge: interleaves two streams", merge_two_streams)
test("merge: equal timestamps keep stream order", merge_equal_timestamps)
test("merge: 64-bit timestamps", merge_64_bit)
test("merge: 5,000 streams of 40 entries", merge_many_streams)
test("median: a single value", lambda: eq(medians([42]), [42.0]))
test("median: even count averages the middle two", lambda: eq(medians([1, 2, 10, 4]), [1.0, 1.5, 2.0, 3.0]))
test("median: unsorted input with duplicates", lambda: eq(medians([7, 3, 3, 9, 1, 3]), [7.0, 5.0, 3.0, 5.0, 3.0, 3.0]))
test(
    "median: falling then rising values",
    lambda: eq(medians([5, 4, 3, 2, 1, 6, 7, 8, 9, 10]), [5.0, 4.5, 4.0, 3.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5]),
)
test("median: large values don't overflow", median_large_values)
test("median: 200,000 records with a median after each", median_many_records)
test("closest: nearest first", closest_nearest_first)
test("closest: ties go to the smaller id", closest_ties)
test("closest: k larger than the number of drivers", lambda: eq(k_closest([D("grace", 2, 2), D("ada", 1, 0)], 0, 0, 5), ["ada", "grace"]))
test("closest: k = 0 and no drivers", closest_k_zero)
test("closest: pickup point away from the origin", closest_away_from_origin)
test("closest: distances need 64 bits", closest_64_bit)

run_tests()
