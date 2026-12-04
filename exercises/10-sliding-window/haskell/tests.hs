{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Exception (evaluate)
import Data.Array (Array, elems, listArray, (!))
import Data.Char (chr)
import Data.List (mapAccumL)
import Dojo
import Solution

-- | Sends one user's requests in order and returns each decision.
decide :: RateLimiter -> String -> [Int] -> [Bool]
decide limiter user = snd . mapAccumL step limiter
  where
    step l now = let (ok, l') = allow user now l in (l', ok)

epoch :: Int
epoch = 1700000000000

-- | A cycle of 90 characters, with 3 and then 2 other characters planted.
longString :: String
longString = map charAt [0 .. 999999]
  where
    charAt i
      | i >= 300000 && i < 300003 = chr (32 + i - 300000)
      | i >= 700000 && i < 700002 = chr (35 + i - 700000)
      | otherwise = chr (37 + i `mod` 90)

manyTimestamps :: [Int]
manyTimestamps = take 1000000 (go 1 epoch)
  where
    go :: Int -> Int -> [Int]
    go state t = let state' = state * 48271 `mod` 2147483647 in t : go state' (t + state' `mod` 7)

-- | Two of every three calls are from one busy user; the rest spread over
-- 20,000 users. Returns (allowed calls, allowed calls from the busy user).
workload :: Array Int String -> (Int, Int)
workload names = go 0 (newLimiter 500 1000) 0 0
  where
    go :: Int -> RateLimiter -> Int -> Int -> (Int, Int)
    go !i !limiter !allowed !hotAllowed
      | i == 300000 = (allowed, hotAllowed)
      | otherwise =
          let hot = i `mod` 3 /= 0
              user = if hot then "hot" else names ! (i * 7919 `mod` 20000)
              (ok, limiter') = allow user i limiter
           in go (i + 1) limiter' (if ok then allowed + 1 else allowed) (if ok && hot then hotAllowed + 1 else hotAllowed)

main :: IO ()
main =
  runTests
    [ test "unique run: empty string" $ eq (longestUniqueRun "") 0
    , test "unique run: one character" $ eq (longestUniqueRun "a") 1
    , test "unique run: all the same character" $ eq (longestUniqueRun "bbbbb") 1
    , test "unique run: classic examples" $ do
        eqMsg "abcabcbb" (longestUniqueRun "abcabcbb") 3
        eqMsg "pwwkew" (longestUniqueRun "pwwkew") 3
    , test "unique run: the whole string" $ eq (longestUniqueRun "abcdef") 6
    , test "unique run: a repeat from before the window doesn't shrink it" $ do
        eqMsg "abba" (longestUniqueRun "abba") 2
        eqMsg "tmmzuxt" (longestUniqueRun "tmmzuxt") 5
    , test "unique run: spaces and punctuation are characters" $ do
        eqMsg "ab, cd!" (longestUniqueRun "ab, cd!") 7
        eqMsg "hi there" (longestUniqueRun "hi there") 6
    , test "unique run: case matters" $ do
        eqMsg "aA" (longestUniqueRun "aA") 2
        eqMsg "abcABCabc" (longestUniqueRun "abcABCabc") 6
    , test "busiest window: no timestamps" $ eq (busiestWindow [] 1000) 0
    , test "busiest window: one timestamp" $ eq (busiestWindow [5] 10) 1
    , test "busiest window: everything in one window" $ eq (busiestWindow [0, 100, 200, 300] 1000) 4
    , test "busiest window: the end of the window is excluded" $ do
        eqMsg "[0, 1000]" (busiestWindow [0, 1000] 1000) 1
        eqMsg "[0, 999]" (busiestWindow [0, 999] 1000) 2
    , test "busiest window: repeated timestamps" $ do
        eqMsg "[7, 7, 7, 7]" (busiestWindow [7, 7, 7, 7] 1) 4
        eqMsg "[1, 1, 2, 2, 2, 3]" (busiestWindow [1, 1, 2, 2, 2, 3] 1) 3
    , test "busiest window: the busiest stretch is in the middle" $ do
        let ts = [0, 10, 500, 510, 520, 530, 2000]
        eqMsg "windowMs 100" (busiestWindow ts 100) 4
        eqMsg "windowMs 30" (busiestWindow ts 30) 3
    , test "busiest window: epoch milliseconds" $
        eq (busiestWindow [epoch, epoch + 500, epoch + 1000, epoch + 1200] 1000) 3
    , test "busiest window: a burst after a quiet stretch" $
        eq (busiestWindow [0, 5000, 5001, 5002, 9000] 10) 3
    , test "limiter: allows up to the limit" $
        eq (decide (newLimiter 3 1000) "ada" [0, 1, 2, 3]) [True, True, True, False]
    , test "limiter: the oldest request leaves the window" $
        eq (decide (newLimiter 2 1000) "ada" [0, 500, 999, 1000, 1001, 1500]) [True, True, False, True, False, True]
    , test "limiter: denied requests don't count" $
        eq (decide (newLimiter 1 100) "ada" [0, 50, 99, 100, 150, 199, 200]) [True, False, False, True, False, False, True]
    , test "limiter: users are independent" $ do
        let l0 = newLimiter 1 1000
            (ada0, l1) = allow "ada" 0 l0
            (grace0, l2) = allow "grace" 0 l1
            (ada1, l3) = allow "ada" 1 l2
            (linus1, l4) = allow "linus" 1 l3
            (grace2, _) = allow "grace" 2 l4
        eqMsg "ada at 0" ada0 True
        eqMsg "grace at 0" grace0 True
        eqMsg "ada at 1" ada1 False
        eqMsg "linus at 1" linus1 True
        eqMsg "grace at 2" grace2 False
    , test "limiter: several calls at the same time" $
        eq (decide (newLimiter 2 10) "ada" [5, 5, 5, 14, 15, 15, 15]) [True, True, False, False, True, True, False]
    , test "limiter: a 1 ms window" $
        eq (decide (newLimiter 1 1) "ada" [0, 0, 1, 1, 2]) [True, False, True, False, True]
    , test "limiter: a long idle gap clears everything" $
        eq
          (decide (newLimiter 3 1000) "ada" [0, 1, 2, 3, 1000000, 1000000, 1000000, 1000000])
          [True, True, True, False, True, True, True, False]
    , test "limiter: epoch milliseconds" $
        eq
          (decide (newLimiter 2 60000) "ada" [epoch, epoch + 1, epoch + 2, epoch + 60000, epoch + 60001, epoch + 60002])
          [True, True, False, True, True, False]
    , test "limiter: separate limiters keep separate state" $ do
        -- A persistent value can't share state by accident, but an older
        -- version must still answer as it did.
        let start = newLimiter 1 1000
            (first0, afterFirst) = allow "ada" 0 start
            (second0, _) = allow "ada" 0 start
            (first1, _) = allow "ada" 1 afterFirst
        eqMsg "first limiter at 0" first0 True
        eqMsg "second limiter at 0" second0 True
        eqMsg "first limiter at 1" first1 False
    , test "unique run: large input" $ do
        let s = longString
        _ <- evaluate (length s)
        within 1000 "longestUniqueRun on 1,000,000 characters" $ eq (longestUniqueRun s) 93
    , test "busiest window: large input" $ do
        let timestamps = manyTimestamps
        _ <- evaluate (sum timestamps)
        within 1000 "busiestWindow on 1,000,000 timestamps" $ eq (busiestWindow timestamps 60000) 20270
    , test "limiter: large workload with one busy user" $ do
        let names = listArray (0, 19999) ['u' : show k | k <- [0 .. 19999 :: Int]]
        _ <- evaluate (sum (map length (elems names)))
        within 1000 "300,000 calls" $ eq (workload names) (250000, 150000)
    ]
