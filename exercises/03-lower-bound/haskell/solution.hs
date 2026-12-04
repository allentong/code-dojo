module Solution (lowerBound) where

import Data.Array (Array, bounds, (!))

lowerBound :: Array Int Int -> Int -> Int
lowerBound xs target = go lo0 (hi0 + 1)
  where
    (lo0, hi0) = bounds xs
    -- Everything before lo is < target and everything from hi on is >= target,
    -- so once the window [lo, hi) is empty, lo is the answer.
    go lo hi
      | lo >= hi = lo
      | xs ! mid < target = go (mid + 1) hi
      | otherwise = go lo mid
      where
        mid = lo + (hi - lo) `div` 2
