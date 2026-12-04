{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Data.List (foldl')
import Dojo
import qualified Solution as LRU

fromInserts :: Int -> [(String, Int)] -> LRU.LRU String Int
fromInserts cap = foldl' (\cache (k, v) -> LRU.insert k v cache) (LRU.empty cap)

-- | Just the value. Use LRU.lookup directly when the refreshed cache matters.
get :: String -> LRU.LRU String Int -> Maybe Int
get k = fst . LRU.lookup k

-- | Seeded workload: returns (hits, checksum, final size).
workload :: (Int, Int, Int)
workload = go 0 1 0 0 (LRU.empty 20000)
  where
    go :: Int -> Int -> Int -> Int -> LRU.LRU Int Int -> (Int, Int, Int)
    go !i !state !hits !checksum !cache
      | i == 200000 = (hits, checksum, LRU.size cache)
      | even state' = go (i + 1) state' hits checksum (LRU.insert k i cache)
      | otherwise = case LRU.lookup k cache of
          (Just v, cache') -> go (i + 1) state' (hits + 1) ((checksum + v) `mod` 1000000007) cache'
          (Nothing, cache') -> go (i + 1) state' hits checksum cache'
      where
        state' = state * 48271 `mod` 2147483647
        k = state' `mod` 30011

main :: IO ()
main =
  runTests
    [ test "lookup on an empty cache misses" $ do
        eq (get "a" (LRU.empty 2)) Nothing
        eq (LRU.size (LRU.empty 2 :: LRU.LRU String Int)) 0
    , test "insert then lookup" $ do
        let cache = fromInserts 2 [("a", 1)]
        eq (get "a" cache) (Just 1)
        eq (LRU.size cache) 1
    , test "insert updates an existing key" $ do
        let cache = fromInserts 2 [("a", 1), ("a", 2)]
        eq (get "a" cache) (Just 2)
        eq (LRU.size cache) 1
    , test "evicts the least recently used key" $ do
        let cache = fromInserts 2 [("a", 1), ("b", 2), ("c", 3)]
        eq (map (`get` cache) ["a", "b", "c"]) [Nothing, Just 2, Just 3]
        eq (LRU.size cache) 2
    , test "lookup refreshes recency" $ do
        let (hit, cache) = LRU.lookup "a" (fromInserts 2 [("a", 1), ("b", 2)])
            cache' = LRU.insert "c" 3 cache
        eq hit (Just 1)
        eq (map (`get` cache') ["a", "b", "c"]) [Just 1, Nothing, Just 3]
    , test "insert refreshes recency" $ do
        let cache = fromInserts 2 [("a", 1), ("b", 2), ("a", 10), ("c", 3)]
        eq (map (`get` cache) ["a", "b", "c"]) [Just 10, Nothing, Just 3]
    , test "capacity 1" $ do
        let cache = fromInserts 1 [("a", 1), ("b", 2)]
        eq (map (`get` cache) ["a", "b"]) [Nothing, Just 2]
        eq (LRU.size cache) 1
    , test "size never exceeds capacity" $ do
        let keys = [[c] | c <- ['a' .. 'j']]
            cache = fromInserts 3 (zip keys [1 ..])
        eq (LRU.size cache) 3
        eq (map (`get` cache) keys) (replicate 7 Nothing ++ [Just 8, Just 9, Just 10])
    , test "a miss changes nothing" $ do
        let (miss, cache) = LRU.lookup "x" (fromInserts 2 [("a", 1), ("b", 2)])
            cache' = LRU.insert "c" 3 cache
        eq miss Nothing
        eq (LRU.size cache) 2
        eq (map (`get` cache') ["a", "b", "c"]) [Nothing, Just 2, Just 3]
    , test "older versions of the cache are unchanged" $ do
        let old = fromInserts 2 [("a", 1), ("b", 2)]
            new = LRU.insert "c" 3 old
        eq (map (`get` old) ["a", "b", "c"]) [Just 1, Just 2, Nothing]
        eq (map (`get` new) ["a", "b", "c"]) [Nothing, Just 2, Just 3]
        eq (LRU.size old) 2
    , test "200,000 operations on a 20,000-entry cache" $
        within 3000 "200,000 operations" $
          eq workload (57839, 975410796, 20000)
    ]
