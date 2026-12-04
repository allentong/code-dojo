{-# LANGUAGE BangPatterns #-}

module Solution (fewestCoins, waysToPay, bestSchedule) where

import Data.Array (Array, listArray, (!))
import Data.List (foldl')
import Data.Maybe (fromMaybe, mapMaybe)

fewestCoins :: [Int] -> Int -> Int
fewestCoins coins amount = fromMaybe (-1) (fewest ! amount)
  where
    -- A lazy array that refers to itself: each entry is computed on first use
    -- from entries for smaller amounts. Nothing means unreachable.
    fewest :: Array Int (Maybe Int)
    fewest = listArray (0, amount) (map best [0 .. amount])
    best 0 = Just 0
    best a = case mapMaybe (\c -> fewest ! (a - c)) (filter (<= a) coins) of
      [] -> Nothing
      counts -> Just (minimum counts + 1)

waysToPay :: [Int] -> Int -> Int
waysToPay coins amount = foldl' addCoin (1 : replicate amount 0) coins !! amount
  where
    -- ways' at a = ways at a + ways' at (a - c). The new list is defined in
    -- terms of itself, shifted right by c places.
    addCoin ways c = ways'
      where
        ways' = zipWith (+) ways (replicate c 0 ++ ways')

bestSchedule :: [Int] -> Int
bestSchedule = fst . foldl' step (0, 0)
  where
    -- (best total so far, best total without the most recent slot)
    step (!best, !bestBefore) payout = (max best (bestBefore + payout), best)
