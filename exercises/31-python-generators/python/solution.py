import heapq
import time
from collections import deque
from collections.abc import Callable, Iterable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from itertools import islice
from typing import Any, TypeVar

T = TypeVar("T")


@dataclass(frozen=True)
class Record:
    ts: int
    level: str
    message: str


def parse_records(lines: Iterable[str]) -> Iterator[Record]:
    """Lazily parse "timestamp level message" lines into Records. Skip blank
    lines and # comments. Raise ValueError("line N: malformed record") when
    the consumer reaches a bad line."""
    for number, line in enumerate(lines, start=1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(maxsplit=2)
        if len(parts) < 2:
            raise ValueError(f"line {number}: malformed record")
        try:
            ts = int(parts[0])
        except ValueError:
            raise ValueError(f"line {number}: malformed record") from None
        message = parts[2] if len(parts) == 3 else ""
        yield Record(ts, parts[1], message)


def sliding_windows(items: Iterable[T], size: int) -> Iterator[tuple[T, ...]]:
    """Yield every run of `size` neighbouring items as a tuple. Raise
    ValueError at the call if size < 1."""
    # A generator body runs on the first next(), so check here, outside it.
    if size < 1:
        raise ValueError(f"size must be at least 1, got {size}")
    return _windows(items, size)


def _windows(items: Iterable[T], size: int) -> Iterator[tuple[T, ...]]:
    window: deque[T] = deque(maxlen=size)
    for item in items:
        window.append(item)
        if len(window) == size:
            yield tuple(window)


def chunked(items: Iterable[T], n: int) -> Iterator[list[T]]:
    """Yield lists of n items, then a shorter list for any leftovers. Raise
    ValueError at the call if n < 1."""
    if n < 1:
        raise ValueError(f"n must be at least 1, got {n}")
    return _chunks(iter(items), n)


def _chunks(it: Iterator[T], n: int) -> Iterator[list[T]]:
    while chunk := list(islice(it, n)):
        yield chunk


def merge_sorted(*streams: Iterable[T], key: Callable[[T], Any] | None = None) -> Iterator[T]:
    """Lazily merge streams that are each sorted by `key` into one sorted
    stream. Equal keys keep stream order."""
    return heapq.merge(*streams, key=key)


@contextmanager
def timed(
    label: str,
    sink: list[tuple[str, float]],
    clock: Callable[[], float] = time.perf_counter,
) -> Iterator[None]:
    """Append (label, seconds the block took) to `sink` when the block ends,
    even if it raises."""
    start = clock()
    try:
        yield
    finally:
        sink.append((label, clock() - start))
