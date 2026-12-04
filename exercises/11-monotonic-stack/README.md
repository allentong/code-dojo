# Price alerts and rolling peaks

A market dashboard alerts traders when a price next goes up, and an ops panel shows the slowest request among the last k. Write the three functions behind them. Each one takes a single pass over its input.

## Days until a higher price

`daysUntilHigher(prices)` returns, for every day, how many days pass until a strictly higher price. If no later day is higher, that day's answer is 0.

| prices | result |
|---|---|
| `[73, 74, 75, 71, 69, 72, 76, 73]` | `[1, 1, 4, 2, 1, 1, 0, 0]` |
| `[3, 3, 4]` | `[2, 1, 0]` (an equal price is not higher) |
| `[5]` | `[0]` |
| `[]` | `[]` |

## Rolling peak

`rollingMax(values, k)` returns the largest value in every window of `k` consecutive values, from left to right. `1 <= k <= n`, so the result has `n - k + 1` entries. Values can be negative.

```
values = [1, 3, -1, -3, 5, 3, 6, 7], k = 3
windows: [1 3 -1] [3 -1 -3] [-1 -3 5] [-3 5 3] [5 3 6] [3 6 7]
result:  [3, 3, 5, 5, 6, 7]
```

## Largest rectangle

`largestRectangle(heights)` reads the heights as a bar chart where every bar is 1 wide. Return the area of the largest rectangle that fits inside the bars. Heights are non-negative. No bars gives 0.

```
heights = [2, 1, 5, 6, 2, 3]  ->  10   (height 5 across the bars of height 5 and 6)
heights = [2, 4]              ->  4
```

Areas can pass 2^31, so the result is a 64-bit integer.

## Limits

Inputs have up to 1,000,000 values. Each function has a timing test at that size, and the rolling peak uses k = 100,000. Looking ahead or back from every element is O(n^2) or O(n * k) and won't finish. Aim for O(n).
