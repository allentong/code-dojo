{-# LANGUAGE BangPatterns #-}

module Solution (Road, cheapestFrom, cheapestPath) where

import Data.Array (Array, accumArray, (!))
import Data.List (foldl')
import qualified Data.IntMap.Strict as IntMap
import qualified Data.Set as Set

-- | A one-way road: (from, to, cost). Costs are never negative.
type Road = (Int, Int, Int)

cheapestFrom :: Int -> [Road] -> Int -> [Int]
cheapestFrom n roads start = [IntMap.findWithDefault (-1) v cost | v <- [0 .. n - 1]]
  where
    (cost, _) = dijkstra n roads start

cheapestPath :: Int -> [Road] -> Int -> Int -> Maybe [Int]
cheapestPath n roads start goal
  | goal `IntMap.member` cost = Just (reverse (walkBack goal))
  | otherwise = Nothing
  where
    (cost, prev) = dijkstra n roads start
    walkBack v
      | v == start = [v]
      | otherwise = v : walkBack (prev IntMap.! v)

-- | The cheapest total from the start to every reachable node, and for each
-- of them the node before it on one cheapest route.
dijkstra :: Int -> [Road] -> Int -> (IntMap.IntMap Int, IntMap.IntMap Int)
dijkstra n roads start = go (Set.singleton (0, start)) (IntMap.singleton start 0) IntMap.empty
  where
    outgoing :: Array Int [(Int, Int)]
    outgoing = accumArray (flip (:)) [] (0, n - 1) [(from, (to, c)) | (from, to, c) <- roads]

    -- The set is the priority queue. It holds one (cost, node) entry for each
    -- node that has been reached but not settled, so the smallest is next.
    go !queue !cost !prev = case Set.minView queue of
      Nothing -> (cost, prev)
      Just ((total, node), rest) ->
        let relax (q, cs, ps) (next, step) =
              let candidate = total + step
               in case IntMap.lookup next cs of
                    Just best | best <= candidate -> (q, cs, ps)
                    old ->
                      ( Set.insert (candidate, next) (maybe q (\best -> Set.delete (best, next) q) old)
                      , IntMap.insert next candidate cs
                      , IntMap.insert next node ps
                      )
            (queue', cost', prev') = foldl' relax (rest, cost, prev) (outgoing ! node)
         in go queue' cost' prev'
