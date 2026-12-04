# Account flows

A ledger keeps one net amount per day for an account, in cents. Positive days are inflows and negative days are outflows. The finance team asks three questions about it.

## Net over a range

`Flows(amounts)` is built once from the ledger. `net(from, to)` returns the sum of the half-open range `amounts[from..to)`, which includes day `from` and excludes day `to`. `0 <= from <= to <= n`, and an empty range (`from == to`) is 0.

```
flows = Flows([500, -200, 300, -1000, 250])
flows.net(0, 5)  ->  -150
flows.net(1, 3)  ->  100
flows.net(2, 2)  ->  0
```

Building takes O(n). Each `net` call must be O(1).

## Periods with an exact net

`countPeriodsWithNet(amounts, k)` counts the non-empty runs of consecutive days whose amounts sum to exactly `k`.

```
amounts = [100, -100, 100, -100], k = 0  ->  4
  days 0 to 1, days 1 to 2, days 2 to 3, and all four days
```

Amounts can be negative, so a sliding window doesn't work here. Adding a day can make the sum go down. The count can pass 2^31, so it is a 64-bit integer.

## Longest break-even run

`longestBreakEven(amounts)` returns the length of the longest run of consecutive days that sums to 0, or 0 if there is none.

| amounts | result |
|---|---|
| `[300, -100, -200, 500, -500, 100]` | `5` (the first five days) |
| `[100, 200]` | `0` |
| `[100, 0, 100]` | `1` |

## Limits

Ledgers have up to 200,000 days. Totals fit in a 64-bit integer. The tests make 1,000,000 `net` calls on a 100,000-day ledger and run the other two functions on 200,000 days. Summing every range is O(n^2) and won't finish. Aim for O(n) overall.
