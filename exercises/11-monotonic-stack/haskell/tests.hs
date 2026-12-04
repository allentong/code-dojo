module Main (main) where

import Control.Exception (evaluate)
import Control.Monad (forM_, void)
import Data.List (foldl', tails)
import Dojo
import Solution

-- | n seeded pseudo-random integers in [lo, hi], the same in every language.
randomInts :: Int -> Int -> Int -> Int -> [Int]
randomInts n seed lo hi = take n [lo + s `mod` (hi - lo + 1) | s <- tail (iterate next seed)]
  where
    next s = s * 48271 `mod` 2147483647

-- | n values (n even) falling from n/2 to 1, then rising from 1 to n/2.
valley :: Int -> [Int]
valley n = [half, half - 1 .. 1] ++ [1 .. half]
  where
    half = n `div` 2

-- | Evaluates every element, so building the input stays outside `within`.
force :: [Int] -> IO ()
force xs = void (evaluate (foldl' (+) 0 xs))

-- | Reports the first differing index instead of printing a million values.
sameList :: String -> [Int] -> [Int] -> IO ()
sameList what actual expected = do
  eqMsg (what ++ " length") (length actual) (length expected)
  case [(i, a, e) | (i, a, e) <- zip3 [0 :: Int ..] actual expected, a /= e] of
    [] -> pure ()
    (i, a, e) : _ -> eqMsg (what ++ " at index " ++ show i) a e

bruteDays :: [Int] -> [Int]
bruteDays prices = [wait p later | p : later <- tails prices]
  where
    wait p later = case [d | (d, q) <- zip [1 ..] later, q > p] of
      d : _ -> d
      [] -> 0

bruteRollingMax :: [Int] -> Int -> [Int]
bruteRollingMax values k = [maximum (take k t) | t <- take (length values - k + 1) (tails values)]

bruteRectangle :: [Int] -> Int
bruteRectangle heights =
  maximum (0 : [low * width | t <- tails heights, (width, low) <- zip [1 ..] (scanl1 min t)])

main :: IO ()
main =
  runTests
    [ test "days until higher: example from the prompt" $
        eq (daysUntilHigher [73, 74, 75, 71, 69, 72, 76, 73]) [1, 1, 4, 2, 1, 1, 0, 0]
    , test "days until higher: no days" $ eq (daysUntilHigher []) []
    , test "days until higher: one day" $ eq (daysUntilHigher [5]) [0]
    , test "days until higher: an equal price is not higher" $ do
        eqMsg "[3, 3, 3]" (daysUntilHigher [3, 3, 3]) [0, 0, 0]
        eqMsg "[3, 3, 4]" (daysUntilHigher [3, 3, 4]) [2, 1, 0]
    , test "days until higher: falling prices all wait for the last day" $
        eq (daysUntilHigher [5, 4, 3, 2, 1, 6]) [5, 4, 3, 2, 1, 0]
    , test "days until higher: rising prices wait one day each" $
        eq (daysUntilHigher [1, 2, 3, 4]) [1, 1, 1, 0]
    , test "days until higher: matches brute force on 2,000 random prices" $ do
        let prices = randomInts 2000 11 1 50
        sameList "days" (daysUntilHigher prices) (bruteDays prices)
    , test "days until higher: 1,000,000 days within 2 s" $ do
        let n = 1000000
            half = n `div` 2
            prices = valley n
            expected = 0 : [n - 2 * i | i <- [1 .. half - 1]] ++ replicate (half - 1) 1 ++ [0]
        force prices
        force expected
        within 2000 "1,000,000 days" $ sameList "days" (daysUntilHigher prices) expected
    , test "rolling max: example from the prompt" $
        eq (rollingMax [1, 3, -1, -3, 5, 3, 6, 7] 3) [3, 3, 5, 5, 6, 7]
    , test "rolling max: a window of 1 returns the values" $ eq (rollingMax [4, -2, 7] 1) [4, -2, 7]
    , test "rolling max: one window covers every value" $ eq (rollingMax [4, -2, 7, 1] 4) [7]
    , test "rolling max: one value" $ eq (rollingMax [7] 1) [7]
    , test "rolling max: repeated values" $ do
        eqMsg "[5, 5, 1, 1], k = 2" (rollingMax [5, 5, 1, 1] 2) [5, 5, 1]
        eqMsg "[4, 4, 4, 2, 4], k = 3" (rollingMax [4, 4, 4, 2, 4] 3) [4, 4, 4]
    , test "rolling max: negative values" $ eq (rollingMax [-5, -2, -8, -1] 2) [-2, -2, -1]
    , test "rolling max: matches brute force on 2,000 random values" $ do
        let values = randomInts 2000 23 (-1000) 1000
        forM_ [1, 2, 3, 10, 100, 1999, 2000] $ \k ->
          sameList ("k = " ++ show k) (rollingMax values k) (bruteRollingMax values k)
    , test "rolling max: 1,000,000 values, window 100,000, within 2 s" $ do
        let n = 1000000
            k = 100000
            values = valley n
            -- In a valley the max of a window is at one of its two ends.
            expected = zipWith max values (drop (k - 1) values)
        force values
        force expected
        within 2000 "1,000,000 values" $ sameList "maxes" (rollingMax values k) expected
    , test "largest rectangle: example from the prompt" $ eq (largestRectangle [2, 1, 5, 6, 2, 3]) 10
    , test "largest rectangle: no bars" $ eq (largestRectangle []) 0
    , test "largest rectangle: one bar" $ eq (largestRectangle [7]) 7
    , test "largest rectangle: zero heights" $ eq (largestRectangle [0, 0, 0]) 0
    , test "largest rectangle: equal heights" $ eq (largestRectangle [3, 3, 3, 3]) 12
    , test "largest rectangle: rising and falling bars" $ do
        eqMsg "rising" (largestRectangle [1, 2, 3, 4, 5]) 9
        eqMsg "falling" (largestRectangle [5, 4, 3, 2, 1]) 9
        eqMsg "[2, 4]" (largestRectangle [2, 4]) 4
    , test "largest rectangle: a zero bar splits the chart" $ eq (largestRectangle [4, 4, 0, 3, 3, 3]) 9
    , test "largest rectangle: area past 2^31" $
        eq (largestRectangle [2000000000, 2000000000]) 4000000000
    , test "largest rectangle: matches brute force on 500 random bars" $ do
        let heights = randomInts 500 37 0 30
        eq (largestRectangle heights) (bruteRectangle heights)
    , test "largest rectangle: 1,000,000 bars within 2 s" $ do
        let heights = valley 1000000
        force heights
        within 2000 "1,000,000 bars" $ eq (largestRectangle heights) 62500250000
    ]
