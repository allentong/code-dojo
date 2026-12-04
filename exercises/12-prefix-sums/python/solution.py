from collections import Counter
from itertools import accumulate


class Flows:
    """Net amounts over ranges of a ledger of daily amounts in cents."""

    def __init__(self, amounts: list[int]) -> None:
        # _prefix[i] is the sum of the first i days, so _prefix[0] == 0.
        self._prefix = list(accumulate(amounts, initial=0))

    def net(self, start: int, stop: int) -> int:
        return self._prefix[stop] - self._prefix[start]


def count_periods_with_net(amounts: list[int], k: int) -> int:
    # How often each prefix sum has appeared so far. The empty prefix counts
    # once, so periods that start on day 0 are found too.
    seen = Counter({0: 1})
    count = 0
    for prefix in accumulate(amounts):
        # A period ending today sums to k when an earlier prefix is prefix - k.
        count += seen[prefix - k]
        seen[prefix] += 1
    return count


def longest_break_even(amounts: list[int]) -> int:
    # The first day count at which each prefix sum appeared. Two equal
    # prefixes mark a run that sums to 0, and the earliest one gives the
    # longest run.
    first_seen = {0: 0}
    best = 0
    for day, prefix in enumerate(accumulate(amounts), start=1):
        # setdefault keeps the earliest day and returns it.
        start = first_seen.setdefault(prefix, day)
        best = max(best, day - start)
    return best
