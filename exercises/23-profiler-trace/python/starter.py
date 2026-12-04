from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class Sample:
    """A profiler sample: a timestamp and the call stack, outermost frame first."""

    ts: int
    stack: tuple[str, ...]


@dataclass(frozen=True)
class Event:
    """A trace event: the frame `name` starts or ends at `ts`."""

    kind: Literal["start", "end"]
    ts: int
    name: str


def to_events(samples: list[Sample]) -> list[Event]:
    """Start and end events for every frame, in the order they happen."""
    raise NotImplementedError("TODO: implement to_events")


def folded(samples: list[Sample]) -> list[str]:
    """One "a;b;c count" line per distinct non-empty stack, sorted by stack text."""
    raise NotImplementedError("TODO: implement folded")


def hottest(samples: list[Sample], k: int) -> list[str]:
    """The k functions with the most self time, as "name total" lines."""
    raise NotImplementedError("TODO: implement hottest")
