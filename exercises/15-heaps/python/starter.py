from dataclasses import dataclass


@dataclass(frozen=True)
class LogEntry:
    """One log line: when it happened (milliseconds since the epoch) and its text."""

    timestamp_ms: int
    message: str


@dataclass(frozen=True)
class Driver:
    id: str
    x: int
    y: int


def merge_streams(streams: list[list[LogEntry]]) -> list[LogEntry]:
    """Merge streams that are each sorted by timestamp into one sorted list.
    Equal timestamps: lower stream index first, then original order."""
    raise NotImplementedError("TODO: implement merge_streams")


class LatencyTracker:
    """Records latencies and reports the median of everything recorded so far."""

    def __init__(self) -> None:
        raise NotImplementedError("TODO: implement LatencyTracker")

    def record(self, ms: int) -> None:
        raise NotImplementedError("TODO: implement record")

    def median(self) -> float:
        """The middle value, or the average of the two middle values when the
        count is even. Only called after at least one record."""
        raise NotImplementedError("TODO: implement median")


def k_closest(drivers: list[Driver], x: int, y: int, k: int) -> list[str]:
    """The ids of the k drivers nearest to (x, y), nearest first, ties by id."""
    raise NotImplementedError("TODO: implement k_closest")
