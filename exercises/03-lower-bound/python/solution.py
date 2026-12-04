from collections.abc import Sequence


def lower_bound(xs: Sequence[int], target: int) -> int:
    """Return the first index i with xs[i] >= target, or len(xs) if there is
    none. `xs` is sorted in ascending order and may contain duplicates."""
    # The answer is always in [lo, hi]; each step halves that window.
    lo, hi = 0, len(xs)
    while lo < hi:
        mid = (lo + hi) // 2
        if xs[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo
