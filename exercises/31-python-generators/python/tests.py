from collections.abc import Callable, Iterable, Iterator
from itertools import count, islice
from typing import Generic, TypeVar

from dojo import check, eq, expect_raises, run_tests, test
from solution import Record, chunked, merge_sorted, parse_records, sliding_windows, timed

T = TypeVar("T")


class Tripwire(Generic[T]):
    """An iterator over `source` that fails the test when more than `allowed`
    items are read from it. `pulled` counts the items read so far."""

    def __init__(self, source: Iterable[T], allowed: int) -> None:
        self._source = iter(source)
        self._allowed = allowed
        self.pulled = 0

    def __iter__(self) -> "Tripwire[T]":
        return self

    def __next__(self) -> T:
        item = next(self._source)
        if self.pulled == self._allowed:
            raise AssertionError(f"read item {self.pulled + 1} of an input, but only {self._allowed} should be needed")
        self.pulled += 1
        return item


def fake_clock(*readings: float) -> Callable[[], float]:
    """A clock that returns the given readings, one per call."""
    return iter(readings).__next__


def endless_log(source: str, start: int, step: int) -> Iterator[str]:
    for ts in count(start, step):
        yield f"{ts} INFO {source} tick"


def parses_fields() -> None:
    lines = ["1712 ERROR disk full\n", "1713 INFO user ada  logged in", "1714 WARN"]
    eq(
        list(parse_records(lines)),
        [
            Record(1712, "ERROR", "disk full"),
            Record(1713, "INFO", "user ada  logged in"),
            Record(1714, "WARN", ""),
        ],
    )


def skips_blanks_and_comments() -> None:
    lines = ["# start of file", "", "   ", "  # indented comment", "  5 INFO up  ", "\n"]
    eq(list(parse_records(lines)), [Record(5, "INFO", "up")])
    eq(list(parse_records([])), [])


def malformed_line() -> None:
    records = parse_records(["1 INFO ok", "# note", "oops", "3 INFO never read"])
    eq(next(records), Record(1, "INFO", "ok"))
    err = expect_raises(ValueError, lambda: next(records))
    eq(str(err), "line 3: malformed record")
    err = expect_raises(ValueError, lambda: list(parse_records(["", "noon INFO lunch"])))
    eq(str(err), "line 2: malformed record", "timestamp that is not an integer")


def parse_reads_only_needed_lines() -> None:
    source = Tripwire(["# start", "1 INFO a", "", "2 WARN b", "3 ERROR c"], allowed=4)
    records = parse_records(source)
    eq(source.pulled, 0, "lines read before the first next()")
    eq(next(records), Record(1, "INFO", "a"))
    eq(source.pulled, 2, "lines read for the first record")
    eq(next(records), Record(2, "WARN", "b"))
    eq(source.pulled, 4, "lines read for the second record")


def parse_endless_input() -> None:
    source = Tripwire(endless_log("web", 0, 5), allowed=3)
    eq(
        list(islice(parse_records(source), 3)),
        [Record(0, "INFO", "web tick"), Record(5, "INFO", "web tick"), Record(10, "INFO", "web tick")],
    )


def windows_overlap() -> None:
    eq(list(sliding_windows([1, 2, 3, 4], 2)), [(1, 2), (2, 3), (3, 4)])
    eq(list(sliding_windows("abcd", 3)), [("a", "b", "c"), ("b", "c", "d")])
    eq(list(sliding_windows([1, 2, 3], 1)), [(1,), (2,), (3,)])
    eq(list(sliding_windows([1, 2, 3], 3)), [(1, 2, 3)])
    eq(list(sliding_windows([1, 2], 3)), [], "fewer items than the size")
    eq(list(sliding_windows([], 2)), [], "no items")


def windows_endless() -> None:
    source = Tripwire(count(), allowed=6)
    windows = sliding_windows(source, 4)
    eq(list(islice(windows, 3)), [(0, 1, 2, 3), (1, 2, 3, 4), (2, 3, 4, 5)])
    eq(source.pulled, 6, "items read for 3 windows of 4")


def chunks_split() -> None:
    eq(list(chunked(range(7), 3)), [[0, 1, 2], [3, 4, 5], [6]])
    eq(list(chunked(range(6), 3)), [[0, 1, 2], [3, 4, 5]], "no empty chunk at the end")
    eq(list(chunked("ab", 5)), [["a", "b"]])
    eq(list(chunked([], 2)), [], "no items")


def chunks_read_only_needed() -> None:
    source = Tripwire(count(), allowed=6)
    chunks = chunked(source, 3)
    eq(next(chunks), [0, 1, 2])
    eq(source.pulled, 3, "items read for the first chunk")
    eq(next(chunks), [3, 4, 5])
    eq(source.pulled, 6, "items read for the second chunk")


def bad_sizes() -> None:
    source = Tripwire(count(), allowed=0)
    expect_raises(ValueError, lambda: sliding_windows(source, 0))
    expect_raises(ValueError, lambda: chunked(source, 0))
    expect_raises(ValueError, lambda: chunked(source, -2))
    eq(source.pulled, 0, "items read")


def stages_return_iterators() -> None:
    stages = {
        "parse_records": parse_records(["1 INFO a"]),
        "sliding_windows": sliding_windows([1, 2], 1),
        "chunked": chunked([1, 2], 1),
        "merge_sorted": merge_sorted([1], [2]),
    }
    for name, result in stages.items():
        check(iter(result) is result, f"{name} returned a {type(result).__name__}; return an iterator instead")


def merges_streams() -> None:
    eq(list(merge_sorted([1, 4, 9], [2, 3, 10])), [1, 2, 3, 4, 9, 10])
    eq(list(merge_sorted([5, 6], [], [1, 7], [2])), [1, 2, 5, 6, 7], "an empty stream")
    eq(list(merge_sorted([1, 1, 2])), [1, 1, 2], "one stream")
    eq(list(merge_sorted()), [], "no streams")
    eq(list(merge_sorted(iter([1, 3]), (n for n in [2, 2]))), [1, 2, 2, 3], "iterators and generators")


def merges_by_key() -> None:
    web = [Record(1, "INFO", "web a"), Record(4, "WARN", "web b")]
    db = [Record(1, "INFO", "db a"), Record(2, "ERROR", "db b"), Record(4, "INFO", "db c")]
    merged = merge_sorted(web, db, key=lambda r: r.ts)
    eq([r.message for r in merged], ["web a", "db a", "db b", "web b", "db c"])
    words = merge_sorted(["fig", "pear"], ["kiwi", "plum"], key=len)
    eq(list(words), ["fig", "pear", "kiwi", "plum"], "equal lengths keep stream order")


def merge_endless() -> None:
    evens = Tripwire(count(0, 2), allowed=6)
    odds = Tripwire(count(1, 2), allowed=6)
    eq(list(islice(merge_sorted(evens, odds), 10)), list(range(10)))


def timed_records_duration() -> None:
    sink: list[tuple[str, float]] = []
    with timed("load", sink, clock=fake_clock(10.0, 12.5)):
        eq(sink, [], "nothing is recorded before the block ends")
    eq(sink, [("load", 2.5)])
    with timed("real clock", sink):
        pass
    label, seconds = sink[1]
    eq(label, "real clock")
    check(0 <= seconds < 1, f"an empty block took {seconds} s with the default clock")


def timed_when_raising() -> None:
    sink: list[tuple[str, float]] = []

    def failing_block() -> None:
        with timed("save", sink, clock=fake_clock(3.0, 4.0)):
            raise KeyError("missing")

    expect_raises(KeyError, failing_block)
    eq(sink, [("save", 1.0)])


def timed_nested() -> None:
    sink: list[tuple[str, float]] = []
    clock = fake_clock(0.0, 1.0, 3.0, 6.0)
    with timed("outer", sink, clock=clock):
        with timed("inner", sink, clock=clock):
            pass
    eq(sink, [("inner", 2.0), ("outer", 6.0)])


def pipeline() -> None:
    web = Tripwire(endless_log("web", 0, 2), allowed=100)
    worker = Tripwire(endless_log("worker", 1, 3), allowed=100)
    merged = merge_sorted(parse_records(web), parse_records(worker), key=lambda r: r.ts)
    batches = chunked(merged, 3)
    sink: list[tuple[str, float]] = []
    with timed("two batches", sink, clock=fake_clock(0.0, 0.5)):
        first_two = list(islice(batches, 2))
    eq([[r.ts for r in batch] for batch in first_two], [[0, 1, 2], [4, 4, 6]])
    eq([r.message for r in first_two[1]], ["web tick", "worker tick", "web tick"], "ties keep stream order")
    eq(sink, [("two batches", 0.5)])
    check(web.pulled + worker.pulled <= 8, f"read {web.pulled + worker.pulled} lines for 6 records")


test("parse_records reads timestamp, level and message", parses_fields)
test("blank lines and # comments are skipped", skips_blanks_and_comments)
test("a malformed line raises ValueError when it is reached", malformed_line)
test("parse_records reads only the lines it needs", parse_reads_only_needed_lines)
test("parse_records works on an endless input", parse_endless_input)
test("sliding_windows yields overlapping tuples", windows_overlap)
test("sliding_windows works on an endless input", windows_endless)
test("chunked yields lists of n and a shorter last one", chunks_split)
test("chunked reads only the items each chunk needs", chunks_read_only_needed)
test("bad sizes raise ValueError at the call, before reading", bad_sizes)
test("every stage returns an iterator, not a list", stages_return_iterators)
test("merge_sorted merges sorted streams", merges_streams)
test("merge_sorted orders by key and keeps stream order on ties", merges_by_key)
test("merge_sorted works on endless streams", merge_endless)
test("timed records how long the block took", timed_records_duration)
test("timed records the time even when the block raises", timed_when_raising)
test("nested timers record the inner block first", timed_nested)
test("the stages compose into one lazy pipeline", pipeline)

run_tests()
