{-# LANGUAGE BangPatterns #-}

module Solution (editDistance, diffLines) where

import Data.Array.Unboxed (UArray, listArray, (!))
import Data.List (foldl')

editDistance :: String -> String -> Int
editDistance a b = last (foldl' nextRow [0 .. length b] (zip [1 ..] a))
  where
    -- prev holds the distances from the first i - 1 characters of a to every
    -- prefix of b. The new row is built left to right, reversed at the end.
    nextRow prev (i, x) = reverse (go [i] prev b)
      where
        go row@(left : _) (diag : up : rest) (y : ys) =
          let cost = if x == y then 0 else 1
              !cell = min (min up left + 1) (diag + cost)
           in go (cell : row) (up : rest) ys
        go row _ _ = row

diffLines :: [String] -> [String] -> [String]
diffLines a b = walk a b 0 0
  where
    n = length a
    m = length b
    -- lcs ! (i, j) is the length of the longest common subsequence of
    -- drop i a and drop j b. Rows are built from the last line of a upwards.
    lcs :: UArray (Int, Int) Int
    lcs = listArray ((0, 0), (n, m)) (concat (scanr rowAbove (replicate (m + 1) 0) a))
    -- The row for line x, built right to left from the row below it. The
    -- last column is 0: nothing is common with an empty rest of b.
    rowAbove x below = foldr cell [0] (zip3 b below (tail below))
      where
        cell (y, down, diag) right@(r : _) =
          let !v = if x == y then diag + 1 else max down r in v : right
    walk (x : xs) (y : ys) i j
      | x == y = ("  " ++ x) : walk xs ys (i + 1) (j + 1)
      | lcs ! (i + 1, j) >= lcs ! (i, j + 1) = ("- " ++ x) : walk xs (y : ys) (i + 1) j
      | otherwise = ("+ " ++ y) : walk (x : xs) ys i (j + 1)
    walk xs ys _ _ = map ("- " ++) xs ++ map ("+ " ++) ys
