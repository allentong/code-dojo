{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Exception (evaluate)
import Data.List (sortOn)
import Dojo
import Solution

-- | Records each value in turn and returns the median after each one.
medians :: [Int] -> [Double]
medians = go emptyTracker
  where
    go _ [] = []
    go t (v : vs) = let t' = record v t in median t' : go t' vs

bigStreams :: [[LogEntry]]
bigStreams =
  [ [LogEntry (j * 1000 + (s * 7919 + j * 104729) `mod` 1000) msg | j <- [0 .. 39]]
  | s <- [0 .. 4999]
  , let msg = 's' : show s
  ]

-- | sortOn is stable, so sorting all entries in stream order gives the expected merge.
bigExpected :: [LogEntry]
bigExpected = sortOn timestampMs (concat bigStreams)

-- | Records 200,000 seeded values and sums the median after each one.
medianSum :: Double
medianSum = go (0 :: Int) (1 :: Int) emptyTracker 0
  where
    go !i !state !t !acc
      | i == 200000 = acc
      | otherwise =
          let state' = state * 48271 `mod` 2147483647
              t' = record (state' `mod` 100000) t
           in go (i + 1) state' t' (acc + median t')

main :: IO ()
main =
  runTests
    [ test "merge: no streams" $ eq (mergeStreams []) []
    , test "merge: empty streams are skipped" $ do
        eq (mergeStreams [[], [LogEntry 1 "a"], []]) [LogEntry 1 "a"]
        eq (mergeStreams [[], []]) []
    , test "merge: interleaves two streams" $
        eq
          (mergeStreams [[LogEntry 1 "a1", LogEntry 4 "a2", LogEntry 9 "a3"], [LogEntry 2 "b1", LogEntry 3 "b2", LogEntry 10 "b3"]])
          [LogEntry 1 "a1", LogEntry 2 "b1", LogEntry 3 "b2", LogEntry 4 "a2", LogEntry 9 "a3", LogEntry 10 "b3"]
    , test "merge: equal timestamps keep stream order" $
        eq
          ( mergeStreams
              [ [LogEntry 1 "a1", LogEntry 5 "a2", LogEntry 5 "a3"]
              , [LogEntry 5 "b1"]
              , [LogEntry 2 "c1", LogEntry 5 "c2"]
              ]
          )
          [LogEntry 1 "a1", LogEntry 2 "c1", LogEntry 5 "a2", LogEntry 5 "a3", LogEntry 5 "b1", LogEntry 5 "c2"]
    , test "merge: 64-bit timestamps" $
        eq
          ( mergeStreams
              [ [LogEntry 1700000000000 "a1", LogEntry 1700000000500 "a2"]
              , [LogEntry 1699999999999 "b1", LogEntry 1700000000250 "b2"]
              ]
          )
          [ LogEntry 1699999999999 "b1"
          , LogEntry 1700000000000 "a1"
          , LogEntry 1700000000250 "b2"
          , LogEntry 1700000000500 "a2"
          ]
    , test "merge: 5,000 streams of 40 entries" $ do
        _ <- evaluate (sum (map timestampMs bigExpected))
        within 1500 "merging 200,000 entries" $ do
          let merged = mergeStreams bigStreams
          eqMsg "length" (length merged) 200000
          eq merged bigExpected
    , test "median: a single value" $ eq (medians [42]) [42]
    , test "median: even count averages the middle two" $ eq (medians [1, 2, 10, 4]) [1, 1.5, 2, 3]
    , test "median: unsorted input with duplicates" $
        eq (medians [7, 3, 3, 9, 1, 3]) [7, 5, 3, 5, 3, 3]
    , test "median: falling then rising values" $
        eq (medians [5, 4, 3, 2, 1, 6, 7, 8, 9, 10]) [5, 4.5, 4, 3.5, 3, 3.5, 4, 4.5, 5, 5.5]
    , test "median: large values don't overflow" $ do
        eq (medians [2000000000, 2100000000, 0]) [2000000000, 2050000000, 2000000000]
        eq (medians [0, 0]) [0, 0]
    , test "median: 200,000 records with a median after each" $
        within 1500 "200,000 records and medians" $
          eqMsg "sum of the medians" medianSum 10002450897.5
    , test "closest: nearest first" $ do
        let drivers = [Driver "ada" 1 1, Driver "grace" 5 5, Driver "linus" (-2) 0, Driver "ken" 0 3]
        eq (kClosest drivers 0 0 2) ["ada", "linus"]
        eq (kClosest drivers 0 0 3) ["ada", "linus", "ken"]
    , test "closest: ties go to the smaller id" $ do
        let drivers =
              [ Driver "noor" 0 5
              , Driver "linus" 4 (-3)
              , Driver "grace" 5 0
              , Driver "ada" 3 4
              , Driver "alan" 1 (-1)
              ]
        eq (kClosest drivers 0 0 3) ["alan", "ada", "grace"]
        eq (kClosest drivers 0 0 5) ["alan", "ada", "grace", "linus", "noor"]
    , test "closest: k larger than the number of drivers" $
        eq (kClosest [Driver "grace" 2 2, Driver "ada" 1 0] 0 0 5) ["ada", "grace"]
    , test "closest: k = 0 and no drivers" $ do
        eq (kClosest [Driver "ada" 0 0] 0 0 0) []
        eq (kClosest [] 3 4 2) []
    , test "closest: pickup point away from the origin" $ do
        let drivers =
              [ Driver "grace" 0 0
              , Driver "ken" (-20) (-3)
              , Driver "ada" (-10) 7
              , Driver "edsger" (-5) 7
              , Driver "linus" (-12) 10
              ]
        eq (kClosest drivers (-10) 7 4) ["ada", "linus", "edsger", "grace"]
    , test "closest: distances need 64 bits" $ do
        let drivers =
              [ Driver "ada" 31000000 (-2000000)
              , Driver "grace" 1000000 27000000
              , Driver "linus" (-20000000) (-20000000)
              , Driver "ken" 25000000 15000000
              ]
        eq (kClosest drivers 1000000 (-2000000) 3) ["linus", "grace", "ken"]
    ]
