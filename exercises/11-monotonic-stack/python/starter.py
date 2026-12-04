def days_until_higher(prices: list[int]) -> list[int]:
    """For each day, the number of days until a strictly higher price, or 0
    if no later day is higher."""
    raise NotImplementedError("TODO: implement days_until_higher")


def rolling_max(values: list[int], k: int) -> list[int]:
    """The largest value in every window of `k` consecutive values, left to
    right. 1 <= k <= len(values), so the result has len(values) - k + 1
    entries."""
    raise NotImplementedError("TODO: implement rolling_max")


def largest_rectangle(heights: list[int]) -> int:
    """The area of the largest rectangle under a bar chart of non-negative
    heights, where every bar is 1 wide. No bars gives 0."""
    raise NotImplementedError("TODO: implement largest_rectangle")
