class Flows:
    """Net amounts over ranges of a ledger of daily amounts in cents."""

    def __init__(self, amounts: list[int]) -> None:
        """Builds the ledger once, in O(n)."""
        raise NotImplementedError("TODO: implement Flows")

    def net(self, start: int, stop: int) -> int:
        """The sum of amounts[start:stop]: day `start` included, day `stop`
        excluded. 0 <= start <= stop <= len(amounts). O(1) per call."""
        raise NotImplementedError("TODO: implement net")


def count_periods_with_net(amounts: list[int], k: int) -> int:
    """How many non-empty runs of consecutive days sum to exactly `k`."""
    raise NotImplementedError("TODO: implement count_periods_with_net")


def longest_break_even(amounts: list[int]) -> int:
    """The length of the longest run of consecutive days that sums to 0, or 0."""
    raise NotImplementedError("TODO: implement longest_break_even")
