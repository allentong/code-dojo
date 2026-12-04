module Main (main) where

import Control.Exception (evaluate)
import Dojo
import Solution

main :: IO ()
main =
  runTests
    [ test "reconcile: both lists empty" $ eq (reconcile [] []) ([], [])
    , test "reconcile: one list empty" $ do
        eq (reconcile [1, 2, 3] []) ([1, 2, 3], [])
        eq (reconcile [] [4, 5]) ([], [4, 5])
    , test "reconcile: identical lists" $ eq (reconcile [2, 4, 6] [2, 4, 6]) ([], [])
    , test "reconcile: interleaved ids" $
        eq (reconcile [1, 3, 5, 7] [2, 3, 6, 7, 9]) ([1, 5], [2, 6, 9])
    , test "reconcile: leftovers after one list runs out" $ do
        eq (reconcile [10, 20, 30, 40, 50] [20]) ([10, 30, 40, 50], [])
        eq (reconcile [5] [1, 2, 3, 5, 8, 13]) ([], [1, 2, 3, 8, 13])
    , test "reconcile: disjoint ranges" $ do
        eq (reconcile [1, 2, 3] [7, 8, 9]) ([1, 2, 3], [7, 8, 9])
        eq (reconcile [7, 8, 9] [1, 2, 3]) ([7, 8, 9], [1, 2, 3])
    , test "reconcile: single ids" $ do
        eq (reconcile [4] [4]) ([], [])
        eq (reconcile [4] [5]) ([4], [5])
    , test "pairs: fewer than two amounts" $ do
        eq (countPairsAtMost [] 100) 0
        eq (countPairsAtMost [5] 100) 0
    , test "pairs: small example" $ eq (countPairsAtMost [1, 2, 3, 4, 5] 6) 6
    , test "pairs: every pair fits" $ eq (countPairsAtMost [1, 2, 3, 4] 100) 6
    , test "pairs: no pair fits" $ eq (countPairsAtMost [10, 20, 30] 15) 0
    , test "pairs: repeated amounts count by index" $ do
        eqMsg "limit 4" (countPairsAtMost [2, 2, 2, 2] 4) 6
        eqMsg "limit 3" (countPairsAtMost [2, 2, 2, 2] 3) 0
    , test "pairs: negative amounts" $ do
        let amounts = [-5, -2, 0, 3, 7]
        eqMsg "limit 1" (countPairsAtMost amounts 1) 5
        eqMsg "limit -7" (countPairsAtMost amounts (-7)) 1
        eqMsg "limit -8" (countPairsAtMost amounts (-8)) 0
    , test "pairs: an amount is never paired with itself" $ do
        eqMsg "[1, 5] limit 2" (countPairsAtMost [1, 5] 2) 0
        eqMsg "[3, 3] limit 6" (countPairsAtMost [3, 3] 6) 1
    , test "pairs: a sum equal to the limit counts" $ do
        eqMsg "limit 0" (countPairsAtMost [-3, 3] 0) 1
        eqMsg "limit -1" (countPairsAtMost [-3, 3] (-1)) 0
    , test "reconcile: large lists in one pass" $ do
        let n = 1000000
            a = [2 * i | i <- [0 .. n - 1]]
            b = [3 * i | i <- [0 .. n - 1]]
            onlyA = filter (\x -> x `mod` 3 /= 0) a
            onlyB = filter (\x -> odd x || x >= 2 * n) b
        _ <- evaluate (sum a + sum b + sum onlyA + sum onlyB)
        within 1000 "reconcile on 1,000,000 ids each" $ do
          let (gotA, gotB) = reconcile a b
          eqMsg "length onlyInA" (length gotA) (length onlyA)
          eqMsg "length onlyInB" (length gotB) (length onlyB)
          eq (gotA, gotB) (onlyA, onlyB)
    , test "pairs: large input, more than 2^31 pairs" $ do
        -- -50,000 to 49,999, each twice.
        let amounts = [i `div` 2 - 50000 | i <- [0 .. 199999]]
        _ <- evaluate (sum amounts)
        within 1000 "countPairsAtMost on 200,000 amounts" $
          eq (countPairsAtMost amounts 10) 10002249862
    ]
