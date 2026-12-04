module Main (main) where

import Dojo
import Solution

main :: IO ()
main =
  runTests
    [ test "no intervals" $ eq (merge []) []
    , test "a single interval" $ eq (merge [(1, 3)]) [(1, 3)]
    , test "overlapping intervals merge" $
        eq (merge [(1, 3), (2, 6), (8, 10), (15, 18)]) [(1, 6), (8, 10), (15, 18)]
    , test "touching intervals merge" $ eq (merge [(1, 4), (4, 5)]) [(1, 5)]
    , test "a gap stays a gap" $ eq (merge [(1, 2), (3, 4)]) [(1, 2), (3, 4)]
    , test "contained intervals disappear" $ eq (merge [(1, 10), (2, 3), (4, 5)]) [(1, 10)]
    , test "unsorted input" $
        eq (merge [(8, 9), (1, 3), (2, 4), (6, 7)]) [(1, 4), (6, 7), (8, 9)]
    , test "duplicates" $ eq (merge [(2, 3), (2, 3)]) [(2, 3)]
    , test "negatives and zero-width intervals" $
        eq (merge [(-5, -1), (-1, -1), (0, 0)]) [(-5, -1), (0, 0)]
    , test "a chain of touching intervals" $
        eq (merge [(1, 2), (2, 3), (3, 4), (4, 5)]) [(1, 5)]
    , test "10,000 disjoint intervals come back sorted" $ do
        let points = [(2 * i, 2 * i) | i <- [0 .. 9999]]
        eq (merge (reverse points)) points
    , test "10,000 shuffled intervals merge into one" $ do
        -- 7919 shares no factor with 10,000, so this visits every i once.
        let shuffled = [(j, j + 1) | i <- [0 .. 9999], let j = i * 7919 `mod` 10000]
        eq (merge shuffled) [(0, 10000)]
    ]
