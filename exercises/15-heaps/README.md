# Merging logs and tracking latency

A log service collects entries from many servers and shows them as one timeline. Next to it, a dashboard tracks the median request latency, and a dispatcher picks the drivers nearest to a pickup. Write the three pieces.

## Merge sorted streams

`mergeStreams(streams)` gets k streams. Each stream is a list of log entries `(timestampMs, message)`, sorted by timestamp. Return all entries in one list sorted by timestamp.

When timestamps are equal, entries from a lower stream index come first, and entries from the same stream keep their original order.

```
stream 0: (1, "a1") (5, "a2") (5, "a3")
stream 1: (5, "b1")
stream 2: (2, "c1") (5, "c2")

merged:   (1, "a1") (2, "c1") (5, "a2") (5, "a3") (5, "b1") (5, "c2")
```

Aim for O(N log k) for N entries in total. Timestamps are milliseconds since the epoch, so they need 64 bits.

## Running median

`LatencyTracker` has two operations:

- `record(ms)` adds one latency.
- `median()` returns the middle value of everything recorded so far. When the count is even, it returns the average of the two middle values. It is only called after at least one `record`.

```
record(7)   median() -> 7
record(3)   median() -> 5      (3, 7)
record(3)   median() -> 3      (3, 3, 7)
record(9)   median() -> 5      (3, 3, 7, 9)
```

Latencies are between 0 and 2,100,000,000. Each fits in a 32-bit int, but the sum of two may not. `record` should be O(log n) and `median` O(1).

## Nearest drivers

`kClosest(drivers, x, y, k)` gets drivers with an id and integer coordinates. Return the ids of the k drivers nearest to the pickup point `(x, y)`, nearest first.

- Distance is the squared Euclidean distance `dx * dx + dy * dy`. There is no need for a square root.
- On equal distances, the smaller id comes first.
- If k is larger than the number of drivers, return all of them. k = 0 gives an empty list.
- Ids are unique. Coordinates are within plus or minus 30,000,000, so a squared distance needs 64 bits.

| Drivers | Pickup | k | Result |
|---|---|---|---|
| ada (1, 1), grace (5, 5), linus (-2, 0), ken (0, 3) | (0, 0) | 2 | `["ada", "linus"]` |
| ada (3, 4), grace (5, 0), alan (1, -1) | (0, 0) | 3 | `["alan", "ada", "grace"]` |

## Size limits

One test merges 5,000 streams of 40 entries. Scanning every stream head to find the next entry won't finish in time. Another records 200,000 latencies and asks for the median after each one. Sorting, or inserting into a sorted list, on every call is too slow.
