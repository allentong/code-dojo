{-# LANGUAGE BangPatterns #-}

module Solution (Flows, flows, net, countPeriodsWithNet, longestBreakEven) where

import Data.Array.Unboxed (UArray, listArray, (!))
import qualified Data.IntMap.Strict as IntMap

-- | prefix ! i is the sum of the first i days, so prefix ! 0 == 0.
newtype Flows = Flows (UArray Int Int)

flows :: [Int] -> Flows
flows amounts = Flows (listArray (0, length amounts) (scanl (+) 0 amounts))

net :: Flows -> Int -> Int -> Int
net (Flows prefix) from to = prefix ! to - prefix ! from

countPeriodsWithNet :: [Int] -> Int -> Int
countPeriodsWithNet amounts k = go amounts 0 (IntMap.singleton 0 1) 0
  where
    -- seen counts how often each prefix sum has appeared. The empty prefix
    -- counts once, so periods that start on day 0 are found too. A period
    -- ending today sums to k when an earlier prefix is prefix - k.
    go [] _ _ !count = count
    go (a : rest) !prefix !seen !count =
      let prefix' = prefix + a
          matches = IntMap.findWithDefault 0 (prefix' - k) seen
       in go rest prefix' (IntMap.insertWith (+) prefix' 1 seen) (count + matches)

longestBreakEven :: [Int] -> Int
longestBreakEven amounts = go (zip [1 ..] amounts) 0 (IntMap.singleton 0 0) 0
  where
    -- firstSeen holds the first index where each prefix sum appeared. Two
    -- equal prefixes mark a run that sums to 0; the earliest gives the longest.
    go [] _ _ !best = best
    go ((i, a) : rest) !prefix !firstSeen !best =
      let prefix' = prefix + a
       in case IntMap.lookup prefix' firstSeen of
            Just start -> go rest prefix' firstSeen (max best (i - start))
            Nothing -> go rest prefix' (IntMap.insert prefix' i firstSeen) best
