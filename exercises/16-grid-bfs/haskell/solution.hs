{-# LANGUAGE BangPatterns #-}

module Solution (shortestRoute, countZones, distanceToCourier) where

import Data.Array.Unboxed (UArray, listArray, (!))
import qualified Data.IntMap.Strict as IntMap
import qualified Data.IntSet as IntSet

-- | The grid flattened row by row: cell (r, c) has index r * width + c.
data Grid = Grid {height :: !Int, width :: !Int, cells :: !(UArray Int Char)}

toGrid :: [String] -> Grid
toGrid rows = Grid h w (listArray (0, h * w - 1) (concat rows))
  where
    h = length rows
    w = case rows of
      row : _ -> length row
      [] -> 0

-- | Indexes of every cell holding this character.
cellsWith :: Char -> Grid -> [Int]
cellsWith ch g = [i | i <- [0 .. height g * width g - 1], cells g ! i == ch]

-- | Walkable neighbours of a cell: up, down, left, right.
neighbours :: Grid -> Int -> [Int]
neighbours g i = filter ((/= '#') . (cells g !)) candidates
  where
    w = width g
    (r, c) = i `divMod` w
    candidates = [i - w | r > 0] ++ [i + w | r < height g - 1] ++ [i - 1 | c > 0] ++ [i + 1 | c < w - 1]

-- | Breadth-first search from every source at once, one layer at a time.
-- Maps each reachable cell to its steps from the nearest source.
distancesFrom :: Grid -> [Int] -> IntMap.IntMap Int
distancesFrom g sources = go 1 sources (IntMap.fromList [(s, 0) | s <- sources])
  where
    go _ [] dist = dist
    go !d frontier dist = go (d + 1) next (IntMap.union dist (IntMap.fromSet (const d) nextSet))
      where
        -- A cell next to two frontier cells appears twice; the set keeps one.
        nextSet = IntSet.fromList [n | i <- frontier, n <- neighbours g i, IntMap.notMember n dist]
        next = IntSet.toList nextSet

shortestRoute :: [String] -> Int
shortestRoute rows = case cellsWith 'E' g of
  end : _ -> IntMap.findWithDefault (-1) end (distancesFrom g (cellsWith 'S' g))
  [] -> -1
  where
    g = toGrid rows

countZones :: [String] -> Int
countZones rows = go 0 IntSet.empty [i | i <- [0 .. height g * width g - 1], cells g ! i /= '#']
  where
    g = toGrid rows
    go :: Int -> IntSet.IntSet -> [Int] -> Int
    go !zones _ [] = zones
    go !zones seen (i : rest)
      | IntSet.member i seen = go zones seen rest
      | otherwise = go (zones + 1) (flood [i] (IntSet.insert i seen)) rest

    -- Depth-first fill with an explicit stack (a list) as the accumulator.
    flood [] seen = seen
    flood (i : stack) seen = flood (new ++ stack) (foldr IntSet.insert seen new)
      where
        new = filter (`IntSet.notMember` seen) (neighbours g i)

distanceToCourier :: [String] -> [[Int]]
distanceToCourier rows =
  [[IntMap.findWithDefault (-1) (r * w + c) dist | c <- [0 .. w - 1]] | r <- [0 .. height g - 1]]
  where
    g = toGrid rows
    w = width g
    dist = distancesFrom g (cellsWith 'C' g)
