module Main (main) where

import Dojo
import Solution
import Text.Printf (printf)

main :: IO ()
main =
  runTests
    [ test "no tasks" $ eq (buildOrder [] []) (Right [])
    , test "no dependencies runs tasks alphabetically" $
        eq (buildOrder ["c", "a", "b"] []) (Right ["a", "b", "c"])
    , test "a chain runs in dependency order" $
        eq (buildOrder ["c", "b", "a"] [("c", "b"), ("b", "a")]) (Right ["c", "b", "a"])
    , test "diamond" $
        eq
          (buildOrder ["a", "b", "c", "d"] [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")])
          (Right ["a", "b", "c", "d"])
    , test "smallest ready task runs first" $
        eq (buildOrder ["c", "b", "a"] [("c", "a")]) (Right ["b", "c", "a"])
    , test "ready set changes as tasks finish" $
        eq (buildOrder ["x", "y", "a", "b"] [("y", "a"), ("x", "b")]) (Right ["x", "b", "y", "a"])
    , test "two-task cycle" $ eq (buildOrder ["a", "b"] [("a", "b"), ("b", "a")]) (Left ["a", "b"])
    , test "self-dependency" $ eq (buildOrder ["a", "b"] [("a", "a")]) (Left ["a"])
    , test "a cycle blocks everything downstream" $
        eq
          (buildOrder ["a", "b", "c", "d"] [("a", "b"), ("b", "c"), ("c", "b"), ("c", "d")])
          (Left ["b", "c", "d"])
    , test "duplicate dependencies count once" $
        eq (buildOrder ["a", "b"] [("a", "b"), ("a", "b")]) (Right ["a", "b"])
    , test "1,000-task chain" $ do
        let names = [printf "t%04d" i | i <- [0 .. 999 :: Int]] :: [String]
            deps = reverse (zip names (drop 1 names))
        eq (buildOrder names deps) (Right names)
    ]
