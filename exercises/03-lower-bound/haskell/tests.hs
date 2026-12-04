module Main (main) where

import Control.Exception (evaluate)
import Control.Monad (forM_)
import Data.Array
import Dojo
import Solution

-- | A zero-based array, the shape lowerBound receives.
arr :: [Int] -> Array Int Int
arr xs = listArray (0, length xs - 1) xs

sample :: Array Int Int
sample = arr [1, 3, 3, 3, 7, 9]

main :: IO ()
main =
  runTests
    [ test "empty array" $ eq (lowerBound (arr []) 7) 0
    , test "single element" $ do
        let one = arr [5]
        eq (lowerBound one 4) 0
        eq (lowerBound one 5) 0
        eq (lowerBound one 6) 1
    , test "target below every element" $ eq (lowerBound sample 0) 0
    , test "target above every element" $ eq (lowerBound sample 10) 6
    , test "duplicates give the first match" $ eq (lowerBound sample 3) 1
    , test "target between elements" $ do
        eq (lowerBound sample 4) 4
        eq (lowerBound sample 8) 5
    , test "all elements equal" $ do
        let twos = arr [2, 2, 2, 2]
        eq (lowerBound twos 1) 0
        eq (lowerBound twos 2) 0
        eq (lowerBound twos 3) 4
    , test "negative numbers" $ do
        let xs = arr [-10, -5, 0, 5, 10]
        eq (lowerBound xs (-7)) 1
        eq (lowerBound xs (-10)) 0
        eq (lowerBound xs 11) 5
    , test "every target from -1 to 20 against 0, 2 .. 18" $ do
        let evens = arr [0, 2 .. 18]
        forM_ [-1 .. 20] $ \t ->
          eqMsg ("target " ++ show t) (lowerBound evens t) ((t + 1) `div` 2)
    , test "200,000 lookups in 1,000,000 elements" $ do
        let n = 1000000
            big = listArray (0, n - 1) [2 * i | i <- [0 .. n - 1]] :: Array Int Int
        _ <- evaluate (sum big)
        within 2000 "200,000 lookups" $
          forM_ [0 .. 199999] $ \j -> do
            let q = j * 7919 `mod` 2000001
            eqMsg ("target " ++ show q) (lowerBound big q) ((q + 1) `div` 2)
    ]
