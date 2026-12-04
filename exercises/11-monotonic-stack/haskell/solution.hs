{-# LANGUAGE BangPatterns #-}

module Solution (daysUntilHigher, rollingMax, largestRectangle) where

import Data.List (foldl')
import Data.Sequence (Seq (..), (|>))
import qualified Data.Sequence as Seq

daysUntilHigher :: [Int] -> [Int]
daysUntilHigher prices = go (reverse (zip [0 ..] prices)) [] []
  where
    -- Walk from the last day back to the first. The stack holds later days
    -- whose prices rise from the top down: a day hidden behind a nearer day
    -- that is at least as high can never be anyone's answer, so it is dropped.
    go [] _ answers = answers
    go ((day, price) : earlier) stack answers =
      let stack' = dropWhile (\(_, p) -> p <= price) stack
          !wait = case stack' of
            (next, _) : _ -> next - day
            [] -> 0
       in go earlier ((day, price) : stack') (wait : answers)

rollingMax :: [Int] -> Int -> [Int]
rollingMax values k = go (zip [0 ..] values) Seq.empty
  where
    -- The deque holds (index, value) pairs whose values strictly fall from
    -- front to back, so its front is the max of the current window.
    go [] _ = []
    go ((i, v) : rest) !deque
      | i >= k - 1 = snd (Seq.index window 0) : go rest window
      | otherwise = go rest window
      where
        window = dropExpired (dropSmaller deque |> (i, v))
        dropSmaller (front :|> (_, w)) | w <= v = dropSmaller front
        dropSmaller d = d
        dropExpired ((j, _) :<| back) | j <= i - k = back
        dropExpired d = d

largestRectangle :: [Int] -> Int
largestRectangle heights = go 0 [] 0 (heights ++ [0])
  where
    -- The stack holds (start, height) pairs with heights rising from the
    -- bottom up. start is the leftmost bar the height reaches. A final bar of
    -- height 0 flushes the stack.
    go _ _ !best [] = best
    go !i stack best (h : hs) =
      let (taller, rest) = span (\(_, height) -> height >= h) stack
          !start = if null taller then i else fst (last taller)
          !best' = foldl' max best [height * (i - s) | (s, height) <- taller]
       in go (i + 1) ((start, h) : rest) best' hs
