# LRU cache

Build a cache with a fixed capacity that evicts the least recently used entry when it is full.

- `get(key)` returns the value if the key is present and marks the key as most recently used.
- `put(key, value)` inserts or updates the value and marks the key as most recently used. If the cache now holds more than `capacity` entries, remove the least recently used one.
- `size` (or `len`) returns how many entries the cache holds.
- Capacity is at least 1.

```
cache = LRU(2)
put(a, 1); put(b, 2)
get(a)        -> 1        a is now the most recent
put(c, 3)     -> evicts b
get(b)        -> missing
```

Make both operations O(1). In Haskell the cache is a persistent value, so O(log n) is fine. Haskell's `lookup` returns the updated cache along with the value, because a read changes recency.

The last test runs 200,000 operations against a 20,000-entry cache. Scanning a list on every call won't finish in time.
