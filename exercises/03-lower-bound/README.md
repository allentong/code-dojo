# Binary search: lower bound

Given an array sorted in ascending order (duplicates allowed) and a target, return the index of the first element that is greater than or equal to the target. If every element is smaller, return the array's length.

```
xs = [1, 3, 3, 3, 7, 9]

target 3   ->  1
target 4   ->  4
target 0   ->  0
target 10  ->  6
```

Lower bound is the building block behind insertion points, range counts and "find the first bad version". It's also the classic off-by-one trap, so write it without looking it up.

The last test does 200,000 lookups (50,000 in Python) in a 1,000,000-element array. A linear scan won't finish in time. You need O(log n).
