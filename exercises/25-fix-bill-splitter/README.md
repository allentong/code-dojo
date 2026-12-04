# Fix the bill splitter

Someone generated this bill splitter with an assistant. It looks right and passes the obvious cases, but the tests show it isn't. Find the bugs and fix them. Don't rewrite it from scratch unless you must: the structure is fine.

The starter is the buggy code. Run the tests, read what fails, and work from there.

## What the code should do

### split

`split(totalCents, weights)` splits a total, in integer cents, among people in proportion to non-negative weights. It uses the largest remainder method:

1. Let `sum` be the sum of the weights. If `sum` is 0 (every weight is 0, or there are none), that is an error. Each starter shows how its language reports it.
2. Each share starts at `floor(total * w / sum)`, computed exactly in integers.
3. The cents left over go one each to the shares with the largest remainder `(total * w) mod sum`. Ties go to the lower index.
4. A negative total splits `|total|` the same way and negates every share.

The shares always add up to the total, and a zero weight always gets 0.

| Call | Result | Why |
|---|---|---|
| `split(100, [1, 2])` | `[33, 67]` | remainders 1 and 2, so the leftover cent goes to the second share |
| `split(100, [1, 1, 1])` | `[34, 33, 33]` | equal remainders, lowest index first |
| `split(10, [2, 1, 1])` | `[5, 3, 2]` | the first share divides exactly; the tie between the others goes to index 1 |
| `split(-100, [1, 1, 1])` | `[-34, -33, -33]` | the split of 100, negated |
| `split(100, [0, 0])` | error | no positive weight |

### formatCents

`formatCents(cents)` formats cents as dollars with a `$`, commas between thousands and always two cent digits. A negative amount puts the minus sign first.

| Cents | Text |
|---|---|
| `1234567` | `"$12,345.67"` |
| `5` | `"$0.05"` |
| `0` | `"$0.00"` |
| `-5` | `"-$0.05"` |
| `-100000` | `"-$1,000.00"` |

## Limits

- Totals and shares are 64-bit integers. The tests keep `total * w` below 2^53.
- Up to 200,000 weights. The last test splits among 200,000 people within a second, so hand out the leftover cents after one sort rather than searching for the largest remainder once per cent.
