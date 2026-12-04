module Main (main) where

import Control.Exception (evaluate)
import Dojo
import Solution

-- | A seeded 600 x 600 city: about 25% walls and 0.5% couriers, S in the
-- top-left corner and E in the bottom-right corner.
city :: [String]
city = withEnd (withStart (chunks (map cellFor (take (n * n) (tail (iterate step 7))))))
  where
    n = 600
    step s = s * 48271 `mod` 2147483647 :: Int
    cellFor s
      | v < 250 = '#'
      | v < 255 = 'C'
      | otherwise = '.'
      where
        v = s `mod` 1000
    chunks [] = []
    chunks xs = let (row, rest) = splitAt n xs in row : chunks rest
    withStart (first : rest) = ('S' : drop 1 first) : rest
    withStart [] = []
    withEnd rows = init rows ++ [take (n - 1) (last rows) ++ "E"]

-- | Forces every cell, so building the grid isn't part of the timing.
forced :: [String] -> IO [String]
forced rows = rows <$ evaluate (length (filter (== '#') (concat rows)))

main :: IO ()
main =
  runTests
    [ test "route: start next to end" $ do
        eq (shortestRoute ["SE"]) 1
        eq (shortestRoute ["E", "S"]) 1
    , test "route: around the walls" $ eq (shortestRoute ["S.#.", ".##.", "...E"]) 5
    , test "route: shortest of several paths" $
        eq (shortestRoute ["S...#", ".##.#", ".#...", ".#.#.", "...#E"]) 8
    , test "route: walled off" $ do
        eq (shortestRoute ["S#E"]) (-1)
        eq (shortestRoute ["S.", "##", ".E"]) (-1)
    , test "route: every non-wall character is walkable" $
        eq (shortestRoute ["S.C.x", "####.", "E...."]) 10
    , test "route: single column" $ eq (shortestRoute ["S", ".", ".", "E"]) 3
    , test "zones: no rows or no walkable cells" $ do
        eq (countZones []) 0
        eq (countZones ["##", "##"]) 0
    , test "zones: separate regions" $ eq (countZones ["..#..", "..#..", "#####", ".#.#."]) 5
    , test "zones: diagonal neighbours are not connected" $ do
        eq (countZones [".#", "#."]) 2
        eq (countZones [".#.#", "#.#.", ".#.#", "#.#."]) 8
    , test "zones: a winding region is one zone" $
        eq (countZones [".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", "......."]) 1
    , test "zones: 600 x 600 open grid is one zone" $ do
        open <- forced (replicate 600 (replicate 600 '.'))
        within 2000 "600 x 600 open grid" $ eq (countZones open) 1
    , test "couriers: one courier in an open grid" $
        eq (distanceToCourier ["...", ".C.", "..."]) [[2, 1, 2], [1, 0, 1], [2, 1, 2]]
    , test "couriers: nearest of two, walls are -1" $
        eq (distanceToCourier ["C..#", ".#..", "...C"]) [[0, 1, 2, -1], [1, -1, 2, 1], [2, 2, 1, 0]]
    , test "couriers: cells no courier can reach are -1" $
        eq (distanceToCourier ["C.#..", "..#.."]) [[0, 1, -1, -1, -1], [1, 2, -1, -1, -1]]
    , test "couriers: no couriers" $ do
        eq (distanceToCourier ["S.", ".E"]) [[-1, -1], [-1, -1]]
        eq (distanceToCourier []) []
    , test "large: route across a 600 x 600 grid with walls" $ do
        grid <- forced city
        within 2000 "route on a 600 x 600 grid" $ eq (shortestRoute grid) 1198
    , test "large: zones in a 600 x 600 grid with walls" $ do
        grid <- forced city
        within 2000 "zones on a 600 x 600 grid" $ eq (countZones grid) 1236
    , test "large: courier distances on a 600 x 600 grid with walls" $ do
        grid <- forced city
        within 2000 "courier distances on a 600 x 600 grid" $ do
          let dist = distanceToCourier grid
              flat = concat dist
          eqMsg "rows" (length dist) 600
          eqMsg "columns" (map length dist) (replicate 600 600)
          eqMsg "sum of the distances" (sum (filter (>= 0) flat)) 2859576
          eqMsg "cells with -1" (length (filter (< 0) flat)) 91812
          eqMsg "largest distance" (maximum flat) 38
    ]
