# Making change

A self-checkout kiosk pays out change from its coin tubes, and a courier picks delivery slots from a list of offers. Both are small dynamic programming problems: solve every smaller amount or shorter list first, then build on those answers.

Write three functions.

## Fewest coins

`fewestCoins(coins, amount)` returns the smallest number of coins that add up to exactly `amount`.

- `coins` holds distinct positive denominations, in any order. Each one can be used any number of times.
- Return 0 when `amount` is 0, and -1 when no combination works.
- Taking the largest coin that fits does not always give the fewest coins, and it can get stuck.

## Ways to pay

`waysToPay(coins, amount)` counts the combinations of coins that add up to exactly `amount`.

- Order doesn't matter: 1 + 2 and 2 + 1 are the same combination.
- An amount of 0 has exactly one way to pay it: no coins.
- The count can exceed 2^31, so return a 64-bit integer.

## Best schedule

`bestSchedule(payouts)` gets the payout in cents of each delivery slot, in order. The courier can't take two adjacent slots. Return the largest total payout.

- Payouts are 0 or more. An empty list gives 0.
- The total can exceed 2^31, so use 64-bit integers.

## Examples

| Call | Result | Why |
|---|---|---|
| `fewestCoins([1, 5, 10, 25], 63)` | 6 | 25 + 25 + 10 + 1 + 1 + 1 |
| `fewestCoins([1, 3, 4], 6)` | 2 | 3 + 3. Largest first gives 4 + 1 + 1 |
| `fewestCoins([4, 6], 8)` | 2 | 4 + 4. Largest first takes 6 and gets stuck |
| `fewestCoins([2], 3)` | -1 | |
| `waysToPay([1, 2, 5], 5)` | 4 | 5, 2+2+1, 2+1+1+1, 1+1+1+1+1 |
| `waysToPay([2, 1], 3)` | 2 | 1+1+1, 1+2 |
| `bestSchedule([2, 7, 9, 3, 1])` | 12 | slots 0, 2 and 4 |
| `bestSchedule([5, 1, 1, 5])` | 10 | slots 0 and 3 |

## Limits

- `amount` is at most 10,000, with up to 10 denominations. Plain recursion without remembering results never finishes at that size. A table filled from 0 upwards also avoids a call stack 10,000 frames deep.
- `payouts` has up to 1,000,000 slots. One test runs that size within 2 seconds, so make a single pass.
