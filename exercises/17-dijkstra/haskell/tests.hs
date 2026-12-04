module Main (main) where

import Control.Exception (evaluate)
import Data.List (foldl', iterate')
import qualified Data.Map.Strict as Map
import qualified Data.Set as Set
import Dojo
import Solution

-- | Fails unless the route goes from start to goal along existing roads and
-- its total, taking the cheapest road for each step, is the expected cost.
-- Any cheapest route passes.
checkPath :: [Road] -> Maybe [Int] -> Int -> Int -> Int -> IO ()
checkPath _ Nothing start goal _ =
  check False ("expected a route from " ++ show start ++ " to " ++ show goal ++ ", got Nothing")
checkPath _ (Just []) _ _ _ = check False "the route is empty"
checkPath roads (Just route) start goal expected = do
  eqMsg "first node" (head route) start
  eqMsg "last node" (last route) goal
  let steps = zip route (drop 1 route)
      needed = Set.fromList steps
      cheapestRoad = Map.fromListWith min [((from, to), c) | (from, to, c) <- roads, (from, to) `Set.member` needed]
      stepCost (i, (a, b)) = case Map.lookup (a, b) cheapestRoad of
        Just c -> pure c
        Nothing -> do
          check False ("step " ++ show i ++ " goes from " ++ show a ++ " to " ++ show b ++ ", but there is no such road")
          pure 0
  costs <- mapM stepCost (zip [1 :: Int ..] steps)
  eqMsg "route cost" (sum costs) expected

example :: [Road]
example = [(0, 1, 10), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 7)]

city :: [Road]
city =
  [ (0, 1, 7), (0, 2, 9), (0, 5, 14), (1, 2, 10), (1, 3, 15), (2, 3, 11)
  , (2, 5, 2), (3, 4, 6), (5, 4, 9), (4, 6, 1), (6, 3, 1)
  ]

bigN :: Int
bigN = 100000

-- | A ring road with cheap tolls through every node, listed backwards, plus
-- expressways between random nodes with expensive tolls. The numbers come
-- from a seeded generator, so every language builds the same map.
bigCity :: [Road]
bigCity = ring ++ take (400000 - bigN) (expressways (drop bigN randoms))
  where
    randoms = drop 1 (iterate' (\s -> s * 48271 `mod` 2147483647) 1)
    ring = zipWith (\i r -> (i, (i + 1) `mod` bigN, r `mod` 10)) [bigN - 1, bigN - 2 .. 0] randoms
    expressways (a : b : c : rest) = (a `mod` bigN, b `mod` bigN, 100000 + c `mod` 900000) : expressways rest
    expressways _ = []

-- | Builds the large map before the clock starts.
forceRoads :: [Road] -> IO ()
forceRoads roads = do
  _ <- evaluate (foldl' (\acc (a, b, c) -> acc + a + b + c) 0 roads)
  pure ()

main :: IO ()
main =
  runTests
    [ test "a single node" $ do
        eq (cheapestFrom 1 [] 0) [0]
        eq (cheapestPath 1 [] 0 0) (Just [0])
    , test "unreachable nodes are -1" $ eq (cheapestFrom 4 [(0, 1, 5)] 0) [0, 5, -1, -1]
    , test "roads are one-way" $ do
        eqMsg "from 0" (cheapestFrom 2 [(1, 0, 3)] 0) [0, -1]
        eqMsg "from 1" (cheapestFrom 2 [(1, 0, 3)] 1) [3, 0]
    , test "a route with more stops can be cheaper" $ do
        eqMsg "from 0" (cheapestFrom 4 example 0) [0, 3, 1, 4]
        eqMsg "from 3" (cheapestFrom 4 example 3) [-1, -1, -1, 0]
    , test "parallel roads: the cheapest one counts" $
        eq (cheapestFrom 3 [(0, 1, 7), (0, 1, 2), (0, 1, 5), (1, 2, 4), (1, 2, 1)] 0) [0, 2, 3]
    , test "self-loops and free roads" $
        eq (cheapestFrom 3 [(0, 0, 0), (0, 1, 0), (1, 1, 4), (1, 0, 0), (1, 2, 0), (2, 2, 9)] 0) [0, 0, 0]
    , test "start in the middle" $
        eq (cheapestFrom 5 [(0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 4, 1), (4, 0, 1)] 2) [3, 4, 0, 1, 2]
    , test "a small city" $ eq (cheapestFrom 7 city 0) [0, 7, 9, 20, 20, 11, 21]
    , test "totals above 2^31 need 64-bit integers" $ do
        let roads =
              [ (0, 1, 1000000000), (1, 2, 1000000000), (2, 3, 1000000000)
              , (3, 4, 1000000000), (0, 4, 5000000000)
              ]
        eq (cheapestFrom 5 roads 0) [0, 1000000000, 2000000000, 3000000000, 4000000000]
        checkPath roads (cheapestPath 5 roads 0 4) 0 4 4000000000
    , test "path from a node to itself" $
        eq (cheapestPath 3 [(0, 1, 1), (1, 0, 1), (1, 1, 0)] 1 1) (Just [1])
    , test "no path to an unreachable node" $ do
        eqMsg "no road reaches 2" (cheapestPath 3 [(0, 1, 1)] 0 2) Nothing
        eqMsg "the only road goes the other way" (cheapestPath 2 [(1, 0, 1)] 0 1) Nothing
        eqMsg "3 has no outgoing roads" (cheapestPath 4 example 3 0) Nothing
    , test "path follows the cheapest route" $ do
        checkPath example (cheapestPath 4 example 0 3) 0 3 4
        checkPath city (cheapestPath 7 city 0 6) 0 6 21
        checkPath city (cheapestPath 7 city 0 3) 0 3 20
    , test "path uses the cheapest parallel road" $ do
        let roads = [(0, 1, 9), (0, 1, 1), (1, 2, 1), (0, 2, 5)]
        checkPath roads (cheapestPath 3 roads 0 2) 0 2 2
    , test "any cheapest path is accepted when routes tie" $ do
        let diamond = [(0, 1, 1), (0, 2, 1), (1, 3, 1), (2, 3, 1)]
        checkPath diamond (cheapestPath 4 diamond 0 3) 0 3 2
    , test "path through free roads and loops" $ do
        let roads = [(0, 1, 0), (1, 0, 0), (1, 1, 0), (1, 2, 0), (2, 1, 0), (2, 3, 3), (0, 3, 4)]
        checkPath roads (cheapestPath 4 roads 0 3) 0 3 3
        checkPath roads (cheapestPath 4 roads 2 0) 2 0 0
    , test "100,000 nodes and 400,000 roads" $ do
        forceRoads bigCity
        cost <- within 3000 "cheapestFrom on 100,000 nodes" $ do
          let cost = cheapestFrom bigN bigCity 0
          _ <- evaluate (foldl' (+) 0 cost)
          pure cost
        eqMsg "length" (length cost) bigN
        eqMsg "unreachable nodes" (length (filter (== -1) cost)) 0
        eqMsg "sum of costs" (foldl' (+) 0 cost) 9943492345
        eqMsg "largest cost" (maximum cost) 126878
        eqMsg "cost to node 48853" (cost !! 48853) 126878
    , test "cheapest path across the large map" $ do
        forceRoads bigCity
        path <- within 3000 "cheapestPath on 100,000 nodes" $ do
          let path = cheapestPath bigN bigCity 0 48853
          _ <- evaluate (maybe 0 length path)
          pure path
        checkPath bigCity path 0 48853 126878
    ]
