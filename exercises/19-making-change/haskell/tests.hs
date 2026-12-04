module Main (main) where

import Control.Exception (evaluate)
import Data.List (foldl')
import Dojo
import Solution

-- | 1,000,000 payouts between 0 and 9,999 from a fixed pseudo-random sequence.
bigPayouts :: [Int]
bigPayouts = take 1000000 (map (`mod` 10000) (tail (iterate next 1)))
  where
    next s = s * 48271 `mod` 2147483647

main :: IO ()
main =
  runTests
    [ test "fewest coins: amount 0 needs no coins" $ do
        eq (fewestCoins [1, 5, 10] 0) 0
        eq (fewestCoins [] 0) 0
    , test "fewest coins: standard coins in any order" $ do
        eq (fewestCoins [1, 5, 10, 25] 63) 6
        eq (fewestCoins [25, 10, 5, 1] 30) 2
    , test "fewest coins: largest coin first is not always best" $ do
        eq (fewestCoins [1, 3, 4] 6) 2
        eq (fewestCoins [1, 5, 6, 9] 11) 2
        eq (fewestCoins [6, 4] 8) 2
    , test "fewest coins: impossible amounts give -1" $ do
        eq (fewestCoins [2] 3) (-1)
        eq (fewestCoins [5, 10] 3) (-1)
        eq (fewestCoins [] 7) (-1)
    , test "fewest coins: one denomination" $ do
        eq (fewestCoins [7] 7) 1
        eq (fewestCoins [7] 700) 100
        eq (fewestCoins [7] 701) (-1)
    , test "fewest coins: amount 10,000 within 2 s" $
        within 2000 "two calls with amount 10,000" $ do
          eq (fewestCoins [83, 186, 408, 419] 10000) 25
          eq (fewestCoins [1, 7, 23, 89, 233, 611] 10000) 20
    , test "ways to pay: amount 0 has exactly one way" $ do
        eq (waysToPay [1, 2, 5] 0) 1
        eq (waysToPay [] 0) 1
    , test "ways to pay: small examples" $ do
        eq (waysToPay [1, 2, 5] 5) 4
        eq (waysToPay [2, 5, 3, 6] 10) 5
    , test "ways to pay: the order of coins doesn't matter" $ do
        eq (waysToPay [1, 2] 3) 2
        eq (waysToPay [2, 1] 4) 3
    , test "ways to pay: no way to pay" $ do
        eq (waysToPay [2] 3) 0
        eq (waysToPay [5, 10] 3) 0
        eq (waysToPay [] 5) 0
    , test "ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s" $
        within 2000 "waysToPay with amount 10,000" $
          eq (waysToPay [1, 2, 5, 10, 20, 50, 100, 200] 10000) 1133873304647601
    , test "best schedule: no slots" $ eq (bestSchedule []) 0
    , test "best schedule: one slot" $ eq (bestSchedule [7]) 7
    , test "best schedule: two slots take the larger" $ do
        eq (bestSchedule [3, 9]) 9
        eq (bestSchedule [9, 3]) 9
    , test "best schedule: every other slot" $ eq (bestSchedule [2, 7, 9, 3, 1]) 12
    , test "best schedule: skipping two slots in a row can win" $ do
        eq (bestSchedule [5, 1, 1, 5]) 10
        eq (bestSchedule [2, 1, 1, 9, 1, 1, 9]) 20
    , test "best schedule: zero payouts" $ do
        eq (bestSchedule [0, 0, 0]) 0
        eq (bestSchedule [0, 5, 0]) 5
    , test "best schedule: totals above 2^31" $
        eq (bestSchedule [2000000000, 1, 2000000000, 1, 2000000000]) 6000000000
    , test "best schedule: 1,000,000 slots within 2 s" $ do
        -- Build the input before the clock starts.
        _ <- evaluate (foldl' (+) 0 bigPayouts)
        within 2000 "bestSchedule on 1,000,000 slots" $
          eq (bestSchedule bigPayouts) 2933008602
    ]
