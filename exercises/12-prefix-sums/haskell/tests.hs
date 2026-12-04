{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Exception (evaluate)
import Control.Monad (forM_, void)
import Data.List (foldl', tails)
import Dojo
import Solution

next :: Int -> Int
next state = state * 48271 `mod` 2147483647

-- | n seeded pseudo-random integers in [lo, hi], the same in every language.
randomInts :: Int -> Int -> Int -> Int -> [Int]
randomInts n seed lo hi = take n [lo + s `mod` (hi - lo + 1) | s <- tail (iterate next seed)]

-- | Amounts that move the balance between the levels 0, 100, ..., 600, so many
-- periods net to 0 and the counts pass 2^31.
boundedWalk :: Int -> Int -> [Int]
boundedWalk n seed = zipWith (-) levels (0 : levels)
  where
    levels = take n [s `mod` 7 * 100 | s <- tail (iterate next seed)]

-- | Evaluates every element, so building the input stays outside `within`.
force :: [Int] -> IO ()
force xs = void (evaluate (foldl' (+) 0 xs))

-- | Sum of the answers to 1,000,000 seeded queries against n days.
queryTotal :: Int -> Flows -> Int
queryTotal n f = go (0 :: Int) 99 0
  where
    go !q !state !total
      | q == 1000000 = total
      | otherwise =
          let s1 = next state
              s2 = next s1
              a = s1 `mod` (n + 1)
              b = s2 `mod` (n + 1)
           in go (q + 1) s2 (total + net f (min a b) (max a b))

-- | Sums of every range that starts at each day, for the brute force checks.
rangeSums :: [Int] -> [[Int]]
rangeSums amounts = map (scanl1 (+)) (tails amounts)

bruteCount :: [Int] -> Int -> Int
bruteCount amounts k = length [() | sums <- rangeSums amounts, s <- sums, s == k]

bruteLongest :: [Int] -> Int
bruteLongest amounts = maximum (0 : [len | sums <- rangeSums amounts, (len, s) <- zip [1 ..] sums, s == 0])

randomLedgers :: [[Int]]
randomLedgers = [map (* 100) (randomInts 300 seed (-3) 3) | seed <- [3, 4, 5]]

main :: IO ()
main =
  runTests
    [ test "net: example from the prompt" $ do
        let f = flows [500, -200, 300, -1000, 250]
        eqMsg "net 0 5" (net f 0 5) (-150)
        eqMsg "net 1 3" (net f 1 3) 100
        eqMsg "net 0 1" (net f 0 1) 500
        eqMsg "net 4 5" (net f 4 5) 250
    , test "net: empty ranges are 0" $ do
        let f = flows [500, -200, 300]
        forM_ [0 .. 3] $ \i -> eqMsg ("net " ++ show i ++ " " ++ show i) (net f i i) 0
    , test "net: empty ledger" $ eq (net (flows []) 0 0) 0
    , test "net: single day" $ do
        let f = flows [-750]
        eqMsg "net 0 1" (net f 0 1) (-750)
        eqMsg "net 1 1" (net f 1 1) 0
    , test "net: totals past 2^31" $ do
        let f = flows [2000000000, 2000000000, 2000000000, -1]
        eqMsg "net 0 3" (net f 0 3) 6000000000
        eqMsg "net 1 4" (net f 1 4) 3999999999
    , test "net: 1,000,000 queries on 100,000 days within 2 s" $ do
        let n = 100000
            amounts = randomInts n 5 (-10000) 10000
        force amounts
        within 2000 "building and 1,000,000 queries" $
          eqMsg "sum of all answers" (queryTotal n (flows amounts)) (-419009883658)
    , test "periods with net: example from the prompt" $ eq (countPeriodsWithNet [100, -100, 100, -100] 0) 4
    , test "periods with net: no days" $ eq (countPeriodsWithNet [] 0) 0
    , test "periods with net: one day" $ do
        eqMsg "k = 500" (countPeriodsWithNet [500] 500) 1
        eqMsg "k = 0" (countPeriodsWithNet [500] 0) 0
    , test "periods with net: periods that start on day 0" $
        eq (countPeriodsWithNet [300, 200, -500, 500] 500) 3
    , test "periods with net: negative amounts" $ eq (countPeriodsWithNet [100, -100, 100] 100) 3
    , test "periods with net: negative target" $ eq (countPeriodsWithNet [-100, -200, 300, -300] (-300)) 3
    , test "periods with net: every run of zero days counts" $ eq (countPeriodsWithNet [0, 0, 0, 0] 0) 10
    , test "periods with net: matches brute force on random ledgers" $
        forM_ (zip [0 :: Int ..] randomLedgers) $ \(i, amounts) ->
          forM_ [0, 100, -200, 700] $ \k ->
            eqMsg ("ledger " ++ show i ++ ", k = " ++ show k) (countPeriodsWithNet amounts k) (bruteCount amounts k)
    , test "periods with net: 200,000 days within 2 s" $ do
        let walk = boundedWalk 200000 7
            drift = randomInts 200000 13 (-500) 1000
        force walk
        force drift
        within 2000 "three counts over 200,000 days" $ do
          eqMsg "bounded walk, k = 0" (countPeriodsWithNet walk 0) 2857086211
          eqMsg "bounded walk, k = 300" (countPeriodsWithNet walk 300) 1634301110
          eqMsg "random amounts, k = 1500" (countPeriodsWithNet drift 1500) 829
    , test "break-even: example from the prompt" $ eq (longestBreakEven [300, -100, -200, 500, -500, 100]) 5
    , test "break-even: no days" $ eq (longestBreakEven []) 0
    , test "break-even: no run sums to 0" $ eq (longestBreakEven [100, 200]) 0
    , test "break-even: one zero day" $ do
        eqMsg "[0]" (longestBreakEven [0]) 1
        eqMsg "[100, 0, 100]" (longestBreakEven [100, 0, 100]) 1
    , test "break-even: the whole ledger" $ eq (longestBreakEven [100, -100]) 2
    , test "break-even: a run in the middle" $ eq (longestBreakEven [500, 100, -100, 200, -200]) 4
    , test "break-even: keeps the earliest start" $ eq (longestBreakEven [100, -100, 100, -100]) 4
    , test "break-even: matches brute force on random ledgers" $
        forM_ (zip [0 :: Int ..] randomLedgers) $ \(i, amounts) ->
          eqMsg ("ledger " ++ show i) (longestBreakEven amounts) (bruteLongest amounts)
    , test "break-even: 200,000 days within 2 s" $ do
        let drift = randomInts 200000 17 (-1000) 1200
            walk = boundedWalk 200000 7
        force drift
        force walk
        within 2000 "two ledgers of 200,000 days" $ do
          eqMsg "random amounts" (longestBreakEven drift) 531
          eqMsg "bounded walk" (longestBreakEven walk) 199997
    ]
