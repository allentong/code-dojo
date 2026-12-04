# Rate limiter

An API allows each user a fixed number of requests in any rolling window. Two warm-up problems use the same sliding-window idea, then you build the limiter.

## Longest run without repeats

`longestUniqueRun(s)` returns the length of the longest substring of `s` in which no character repeats.

| s | result | run |
|---|---|---|
| `"abcabcbb"` | 3 | `abc` |
| `"bbbbb"` | 1 | `b` |
| `"pwwkew"` | 3 | `wke` |
| `"abba"` | 2 | `ab` or `ba` |
| `""` | 0 | |

Compare characters exactly. `a` and `A` differ, and spaces and punctuation count. The tests use ASCII only. One test has 1,000,000 characters, so look at each character a constant number of times.

## Busiest window

`busiestWindow(timestamps, windowMs)` gets request times in milliseconds, sorted ascending, possibly repeated. Return the largest number of timestamps inside any half-open window `[t, t + windowMs)`. `windowMs` is at least 1. No timestamps gives 0.

```
timestamps = [0, 10, 500, 510, 520, 530, 2000], windowMs = 100  ->  4   500 to 530
timestamps = [0, 1000], windowMs = 1000                          ->  1   the end is excluded
timestamps = [7, 7, 7, 7], windowMs = 1                          ->  4
```

Timestamps can be epoch milliseconds, so use 64-bit integers. One test has 1,000,000 timestamps and a one-minute window.

## The limiter

`RateLimiter(limit, windowMs)` has one method, `allow(userId, nowMs) -> bool`.

- A request is allowed when the user has fewer than `limit` allowed requests with a timestamp greater than `nowMs - windowMs`. An allowed request then counts against the user.
- A denied request doesn't count.
- Each user has their own limit.
- `nowMs` never decreases from one call to the next. Several calls can share a timestamp.

```
limiter = RateLimiter(2, 1000)
allow("ada", 0)       -> true
allow("ada", 500)     -> true
allow("ada", 999)     -> false   0 and 500 are both in the window
allow("ada", 1000)    -> true    0 is not greater than 1000 - 1000, so it has left
allow("ada", 1001)    -> false   500 and 1000 count; the denied 999 doesn't
allow("grace", 1001)  -> true    users are independent
```

Drop timestamps once they leave a user's window, so a check never looks at more than `limit` of them. A queue of allowed timestamps per user does this. The last test makes 300,000 calls across 20,000 users. One busy user in it gets 150,000 requests allowed over time, so keeping every timestamp forever is too slow.

In Haskell the limiter is a persistent value, and `allow` returns the decision along with the updated limiter.
