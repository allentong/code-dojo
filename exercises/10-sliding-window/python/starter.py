def longest_unique_run(s: str) -> int:
    """Returns the length of the longest substring of `s` with no repeated character."""
    raise NotImplementedError("TODO: implement longest_unique_run")


def busiest_window(timestamps: list[int], window_ms: int) -> int:
    """Returns the largest number of timestamps inside any window
    [t, t + window_ms). `timestamps` is sorted ascending and may repeat;
    `window_ms` is at least 1."""
    raise NotImplementedError("TODO: implement busiest_window")


class RateLimiter:
    """Allows each user at most `limit` requests in any rolling window of `window_ms` milliseconds."""

    def __init__(self, limit: int, window_ms: int) -> None:
        raise NotImplementedError("TODO: implement RateLimiter")

    def allow(self, user_id: str, now_ms: int) -> bool:
        """True when the user has fewer than `limit` allowed requests with a
        timestamp greater than `now_ms - window_ms`. An allowed request counts;
        a denied one doesn't. `now_ms` never decreases from one call to the next."""
        raise NotImplementedError("TODO: implement allow")
