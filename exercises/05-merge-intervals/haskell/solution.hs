module Solution (merge) where

import Data.List (sortOn)

merge :: [(Int, Int)] -> [(Int, Int)]
merge = go . sortOn fst
  where
    go ((s1, e1) : (s2, e2) : rest)
      | s2 <= e1 = go ((s1, max e1 e2) : rest)
      | otherwise = (s1, e1) : go ((s2, e2) : rest)
    go intervals = intervals
