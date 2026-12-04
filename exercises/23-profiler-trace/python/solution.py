from collections import Counter, defaultdict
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
    events: list[Event] = []
    open_frames: tuple[str, ...] = ()
    for sample in samples:
        _switch_stack(events, open_frames, sample.stack, sample.ts)
        open_frames = sample.stack
    if samples:
        _switch_stack(events, open_frames, (), samples[-1].ts)
    return events


def _switch_stack(events: list[Event], old: tuple[str, ...], new: tuple[str, ...], ts: int) -> None:
    """Appends the events that turn stack `old` into stack `new` at time `ts`."""
    common = 0
    while common < len(old) and common < len(new) and old[common] == new[common]:
        common += 1
    events.extend(Event("end", ts, name) for name in reversed(old[common:]))
    events.extend(Event("start", ts, name) for name in new[common:])


def folded(samples: list[Sample]) -> list[str]:
    """One "a;b;c count" line per distinct non-empty stack, sorted by stack text."""
    counts = Counter(";".join(sample.stack) for sample in samples if sample.stack)
    return [f"{stack} {count}" for stack, count in sorted(counts.items())]


def hottest(samples: list[Sample], k: int) -> list[str]:
    """The k functions with the most self time, as "name total" lines."""
    self_time: defaultdict[str, int] = defaultdict(int)
    for current, following in zip(samples, samples[1:]):
        if current.stack:
            self_time[current.stack[-1]] += following.ts - current.ts
    ranked = sorted(self_time.items(), key=lambda item: (-item[1], item[0]))
    return [f"{name} {total}" for name, total in ranked[:k]]
