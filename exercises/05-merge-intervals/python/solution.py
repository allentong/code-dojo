def merge(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Merge closed intervals (start, end) that overlap or touch, and return
    the result sorted by start. Don't modify `intervals`."""
    merged: list[tuple[int, int]] = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            last_start, last_end = merged[-1]
            merged[-1] = (last_start, max(last_end, end))
        else:
            merged.append((start, end))
    return merged
