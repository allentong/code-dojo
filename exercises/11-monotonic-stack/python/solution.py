from collections import deque


def days_until_higher(prices: list[int]) -> list[int]:
    """For each day, the number of days until a strictly higher price, or 0
    if no later day is higher."""
    result = [0] * len(prices)
    # Days still waiting for a higher price. Their prices never rise from the
    # bottom of the stack to the top, so only the top needs checking.
    waiting: list[int] = []
    for day, price in enumerate(prices):
        while waiting and prices[waiting[-1]] < price:
            earlier = waiting.pop()
            result[earlier] = day - earlier
        waiting.append(day)
    return result


def rolling_max(values: list[int], k: int) -> list[int]:
    """The largest value in every window of `k` consecutive values, left to
    right. 1 <= k <= len(values), so the result has len(values) - k + 1
    entries."""
    result: list[int] = []
    # Indexes whose values strictly fall from front to back, so the front is
    # the max of the current window.
    window: deque[int] = deque()
    for i, value in enumerate(values):
        while window and values[window[-1]] <= value:
            window.pop()
        window.append(i)
        if window[0] <= i - k:
            window.popleft()
        if i >= k - 1:
            result.append(values[window[0]])
    return result


def largest_rectangle(heights: list[int]) -> int:
    """The area of the largest rectangle under a bar chart of non-negative
    heights, where every bar is 1 wide. No bars gives 0."""
    best = 0
    # Indexes of bars whose heights never fall from bottom to top. A bar is
    # popped when a lower one arrives: that is its right edge, and its left
    # edge is just past the bar below it on the stack.
    stack: list[int] = []
    for i, height in enumerate([*heights, 0]):  # the final 0 flushes the stack
        while stack and heights[stack[-1]] >= height:
            top = stack.pop()
            left = stack[-1] + 1 if stack else 0
            best = max(best, heights[top] * (i - left))
        stack.append(i)
    return best
