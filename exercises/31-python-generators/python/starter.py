import time
from collections.abc import Callable, Iterable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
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
    raise NotImplementedError("TODO: implement parse_records")


def sliding_windows(items: Iterable[T], size: int) -> Iterator[tuple[T, ...]]:
    """Yield every run of `size` neighbouring items as a tuple. Raise
    ValueError at the call if size < 1."""
    raise NotImplementedError("TODO: implement sliding_windows")


def chunked(items: Iterable[T], n: int) -> Iterator[list[T]]:
    """Yield lists of n items, then a shorter list for any leftovers. Raise
    ValueError at the call if n < 1."""
    raise NotImplementedError("TODO: implement chunked")


def merge_sorted(*streams: Iterable[T], key: Callable[[T], Any] | None = None) -> Iterator[T]:
    """Lazily merge streams that are each sorted by `key` into one sorted
    stream. Equal keys keep stream order."""
    raise NotImplementedError("TODO: implement merge_sorted")


@contextmanager
def timed(
    label: str,
    sink: list[tuple[str, float]],
    clock: Callable[[], float] = time.perf_counter,
) -> Iterator[None]:
    """Append (label, seconds the block took) to `sink` when the block ends,
    even if it raises."""
    raise NotImplementedError("TODO: implement timed")
