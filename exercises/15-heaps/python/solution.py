import heapq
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
    # One heap item per stream: the head's timestamp, the stream index to break
    # ties, and the head's position in its stream.
    heads = [(stream[0].timestamp_ms, s, 0) for s, stream in enumerate(streams) if stream]
    heapq.heapify(heads)
    merged: list[LogEntry] = []
    while heads:
        _, s, i = heads[0]
        merged.append(streams[s][i])
        if i + 1 < len(streams[s]):
            heapq.heapreplace(heads, (streams[s][i + 1].timestamp_ms, s, i + 1))
        else:
            heapq.heappop(heads)
    return merged


class LatencyTracker:
    """Records latencies and reports the median of everything recorded so far."""

    def __init__(self) -> None:
        # The lower half is a max-heap, stored negated because heapq only does
        # min-heaps. The upper half is a min-heap. When the count is odd, the
        # lower half holds the extra value.
        self._lower: list[int] = []
        self._upper: list[int] = []

    def record(self, ms: int) -> None:
        if self._lower and ms > -self._lower[0]:
            heapq.heappush(self._upper, ms)
        else:
            heapq.heappush(self._lower, -ms)
        if len(self._lower) > len(self._upper) + 1:
            heapq.heappush(self._upper, -heapq.heappop(self._lower))
        elif len(self._upper) > len(self._lower):
            heapq.heappush(self._lower, -heapq.heappop(self._upper))

    def median(self) -> float:
        """The middle value, or the average of the two middle values when the
        count is even. Only called after at least one record."""
        if len(self._lower) > len(self._upper):
            return float(-self._lower[0])
        return (-self._lower[0] + self._upper[0]) / 2


def k_closest(drivers: list[Driver], x: int, y: int, k: int) -> list[str]:
    """The ids of the k drivers nearest to (x, y), nearest first, ties by id."""
    # nsmallest keeps a heap of the best k seen so far: O(n log k).
    nearest = heapq.nsmallest(k, drivers, key=lambda d: ((d.x - x) ** 2 + (d.y - y) ** 2, d.id))
    return [d.id for d in nearest]
