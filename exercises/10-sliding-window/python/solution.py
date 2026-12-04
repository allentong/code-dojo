from collections import defaultdict, deque


def longest_unique_run(s: str) -> int:
    last_seen: dict[str, int] = {}
    start = 0  # first index of the current run
    best = 0
    for i, ch in enumerate(s):
        # Only a repeat inside the current run moves the start. Older ones are
        # already behind it, and the start never moves backwards.
        if last_seen.get(ch, -1) >= start:
            start = last_seen[ch] + 1
        last_seen[ch] = i
        best = max(best, i - start + 1)
    return best


def busiest_window(timestamps: list[int], window_ms: int) -> int:
    best = 0
    left = 0
    for right, newest in enumerate(timestamps):
        # Drop everything too old to share a window with the newest timestamp.
        while newest - timestamps[left] >= window_ms:
            left += 1
        best = max(best, right - left + 1)
    return best


class RateLimiter:
    def __init__(self, limit: int, window_ms: int) -> None:
        self._limit = limit
        self._window_ms = window_ms
        # Each user's allowed timestamps inside the window, oldest first.
        self._users: defaultdict[str, deque[int]] = defaultdict(deque)

    def allow(self, user_id: str, now_ms: int) -> bool:
        times = self._users[user_id]
        expired = now_ms - self._window_ms
        while times and times[0] <= expired:
            times.popleft()
        if len(times) >= self._limit:
            return False
        times.append(now_ms)
        return True
