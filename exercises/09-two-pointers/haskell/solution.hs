{-# LANGUAGE BangPatterns #-}

module Solution (reconcile, countPairsAtMost) where

reconcile :: [Int] -> [Int] -> ([Int], [Int])
reconcile = go [] []
  where
    -- The accumulators collect unmatched ids newest first.
    go onlyA onlyB (x : xs) (y : ys) = case compare x y of
      EQ -> go onlyA onlyB xs ys
      -- The other list has passed x without seeing it, so it doesn't have x.
      LT -> go (x : onlyA) onlyB xs (y : ys)
      GT -> go onlyA (y : onlyB) (x : xs) ys
    -- One list ran out: whatever is left in the other has no match.
    go onlyA onlyB xs ys = (reverse onlyA ++ xs, reverse onlyB ++ ys)

-- | Walks the list from the front and its reverse from the back at the same
-- time: the two pointers, without an array.
countPairsAtMost :: [Int] -> Int -> Int
countPairsAtMost amounts limit = go 0 (length amounts - 1) amounts (reverse amounts) 0
  where
    go !lo !hi lows@(low : lows') highs@(high : highs') !count
      | lo >= hi = count
      -- low also fits with every index between lo and hi.
      | low + high <= limit = go (lo + 1) hi lows' highs (count + hi - lo)
      -- high is too big even for the smallest amount left.
      | otherwise = go lo (hi - 1) lows highs' count
    go _ _ _ _ count = count
