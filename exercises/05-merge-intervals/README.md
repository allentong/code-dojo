# Merge intervals

Given a list of closed intervals `[start, end]` with `start <= end`, merge every pair that overlaps or touches. Return the merged intervals sorted by start.

```
[[1,3], [2,6], [8,10], [15,18]]  ->  [[1,6], [8,10], [15,18]]
[[1,4], [4,5]]                   ->  [[1,5]]          touching counts
[[1,2], [3,4]]                   ->  [[1,2], [3,4]]   a gap stays a gap
[[1,10], [2,3]]                  ->  [[1,10]]
```

The input can be in any order. Don't modify it. Return a new list.
