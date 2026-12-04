{-# LANGUAGE BangPatterns #-}

module Solution (longestUniqueRun, busiestWindow, RateLimiter, newLimiter, allow) where

import qualified Data.Map.Strict as Map
import Data.Maybe (fromMaybe)
import Data.Sequence (Seq, (|>))
import qualified Data.Sequence as Seq

longestUniqueRun :: String -> Int
longestUniqueRun = go Map.empty 0 0 . zip [0 ..]
  where
    -- start is the first index of the current run. Only a repeat inside the
    -- run moves it, and it never moves backwards.
    go _ _ !best [] = best
    go lastSeen !start !best ((i, c) : rest) =
      let start' = maybe start (max start . (+ 1)) (Map.lookup c lastSeen)
       in go (Map.insert c i lastSeen) start' (max best (i - start' + 1)) rest

-- | The left edge walks the same list as the right edge, a few steps behind.
-- `inside` counts the timestamps between them.
busiestWindow :: [Int] -> Int -> Int
busiestWindow timestamps windowMs = go timestamps timestamps 0 0
  where
    go _ [] _ !best = best
    go window (newest : rest) !inside !best = go window' rest inside' (max best inside')
      where
        (window', inside') = dropOld window (inside + 1)
        -- Drop everything too old to share a window with the newest timestamp.
        dropOld (oldest : older) !n
          | newest - oldest >= windowMs = dropOld older (n - 1)
        dropOld ts n = (ts, n)

data RateLimiter = RateLimiter
  { limit :: !Int
  , windowMs :: !Int
  , users :: !(Map.Map String (Seq Int)) -- allowed timestamps in the window, oldest first
  }

newLimiter :: Int -> Int -> RateLimiter
newLimiter lim window = RateLimiter {limit = lim, windowMs = window, users = Map.empty}

allow :: String -> Int -> RateLimiter -> (Bool, RateLimiter)
allow userId nowMs limiter = (allowed, limiter {users = users'})
  where
    -- alterF finds the user once and hands back the decision with the new map.
    (allowed, users') = Map.alterF admit userId (users limiter)
    admit entry
      | Seq.length times < limit limiter = (True, Just (times |> nowMs))
      | otherwise = (False, Just times)
      where
        times = Seq.dropWhileL (<= nowMs - windowMs limiter) (fromMaybe Seq.empty entry)
