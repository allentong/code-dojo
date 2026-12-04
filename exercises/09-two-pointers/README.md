# Reconcile sorted ledgers

Two systems export the same day's transaction ids, each sorted ascending. Find what each side is missing. Then count pairs of amounts that fit under a limit, a check a bundling rule might run before it pairs up small orders.

## Missing ids

`reconcile(a, b)` gets two lists of ids. Each is sorted ascending and has no duplicates. Return two lists, both ascending:

- `onlyInA`: the ids in `a` that are not in `b`
- `onlyInB`: the ids in `b` that are not in `a`

| a | b | onlyInA | onlyInB |
|---|---|---|---|
| `[1, 3, 5, 7]` | `[2, 3, 6, 7, 9]` | `[1, 5]` | `[2, 6, 9]` |
| `[10, 20, 30]` | `[]` | `[10, 20, 30]` | `[]` |
| `[4]` | `[4]` | `[]` | `[]` |

Do it in one merge-style pass, O(n + m). One test reconciles two lists of 1,000,000 ids each.

## Pairs within a limit

`countPairsAtMost(amounts, limit)` gets amounts sorted ascending. They may repeat and may be negative. Count the index pairs `i < j` with `amounts[i] + amounts[j] <= limit`.

| amounts | limit | result | why |
|---|---|---|---|
| `[1, 2, 3, 4, 5]` | 6 | 6 | 1+2, 1+3, 1+4, 1+5, 2+3, 2+4 |
| `[2, 2, 2, 2]` | 4 | 6 | every pair of indexes |
| `[-5, -2, 0, 3, 7]` | 1 | 5 | |
| `[3]` | 10 | 0 | one amount has no partner |

Pairs are counted by index, so equal amounts at different indexes make different pairs. An amount is never paired with itself.

Aim for O(n) with two pointers. One test has 200,000 amounts and more than 2^31 pairs, so return a 64-bit count.
