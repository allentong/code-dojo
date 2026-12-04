module Solution (longestUniqueRun, busiestWindow, RateLimiter, newLimiter, allow) where

-- | The length of the longest substring with no repeated character.
longestUniqueRun :: String -> Int
longestUniqueRun = error "TODO: implement longestUniqueRun"

-- | The largest number of timestamps inside any window [t, t + windowMs).
-- The timestamps are sorted ascending and may repeat; windowMs is at least 1.
busiestWindow :: [Int] -> Int -> Int
busiestWindow = error "TODO: implement busiestWindow"

-- | Allows each user at most `limit` requests in any rolling window.
data RateLimiter = RateLimiter -- TODO: replace with your representation

-- | A limiter with a limit and a window length in milliseconds.
newLimiter :: Int -> Int -> RateLimiter
newLimiter = error "TODO: implement newLimiter"

-- | allow userId nowMs limiter: True when the user has fewer than `limit`
-- allowed requests with a timestamp greater than nowMs - windowMs, plus the
-- updated limiter. A denied request doesn't count. nowMs never decreases
-- from one call to the next.
allow :: String -> Int -> RateLimiter -> (Bool, RateLimiter)
allow = error "TODO: implement allow"
