module Main (main) where

import Control.Exception (evaluate)
import Data.List (isPrefixOf)
import Dojo
import Solution

-- | A fixed pseudo-random sequence, the same in every language.
lcg :: Int -> [Int]
lcg count = take count (tail (iterate (\s -> s * 48271 `mod` 2147483647) 1))

main :: IO ()
main =
  runTests
    [ test "edit distance: identical strings" $ do
        eq (editDistance "kitten" "kitten") 0
        eq (editDistance "" "") 0
    , test "edit distance: to and from the empty string" $ do
        eq (editDistance "" "abc") 3
        eq (editDistance "abc" "") 3
    , test "edit distance: one substitution" $ eq (editDistance "cat" "cut") 1
    , test "edit distance: classic examples" $ do
        eq (editDistance "kitten" "sitting") 3
        eq (editDistance "flaw" "lawn") 2
        eq (editDistance "intention" "execution") 5
    , test "edit distance: is symmetric" $ do
        eq (editDistance "sunday" "saturday") 3
        eq (editDistance "saturday" "sunday") 3
    , test "edit distance: case matters" $ eq (editDistance "Ada" "ada") 1
    , test "edit distance: nothing in common" $ do
        eq (editDistance "abc" "xyz") 3
        eq (editDistance "ab" "xyz") 3
    , test "edit distance: two long strings within 2 s" $ do
        let (a, b) = splitAt 2000 (map (\s -> "abcd" !! (s `mod` 4)) (lcg 4000))
        -- Build the input before the clock starts.
        _ <- evaluate (length (filter (== 'a') (a ++ b)))
        within 2000 "editDistance on 2,000 x 2,000" $ eq (editDistance a b) 1058
    , test "diff: both files empty" $ eq (diffLines [] []) []
    , test "diff: identical files keep every line" $
        eq (diffLines ["a", "b", "c"] ["a", "b", "c"]) ["  a", "  b", "  c"]
    , test "diff: every line added or removed" $ do
        eq (diffLines [] ["x", "y"]) ["+ x", "+ y"]
        eq (diffLines ["x", "y"] []) ["- x", "- y"]
    , test "diff: one changed line is a removal then an addition" $ do
        eq (diffLines ["a", "b", "c"] ["a", "B", "c"]) ["  a", "- b", "+ B", "  c"]
        eq (diffLines ["x"] ["y"]) ["- x", "+ y"]
    , test "diff: lines inserted in the middle" $
        eq (diffLines ["a", "d"] ["a", "b", "c", "d"]) ["  a", "+ b", "+ c", "  d"]
    , test "diff: keeps the longest common part" $ do
        eq (diffLines ["a", "b", "c", "d", "e"] ["e", "a", "b", "c", "d"]) ["+ e", "  a", "  b", "  c", "  d", "- e"]
        eq (diffLines ["e", "a", "b", "c", "d"] ["a", "b", "c", "d", "e"]) ["- e", "  a", "  b", "  c", "  d", "+ e"]
    , test "diff: ties prefer removing from a" $ do
        eq (diffLines ["a", "b"] ["b", "a"]) ["- a", "  b", "+ a"]
        eq (diffLines ["x", "x", "y"] ["x", "y", "y"]) ["  x", "- x", "  y", "+ y"]
    , test "diff: lines are compared exactly" $
        eq (diffLines ["a", "", "b "] ["a", "", "b"]) ["  a", "  ", "- b ", "+ b"]
    , test "diff: config file" $
        eq
          ( diffLines
              ["host = example.com", "port = 8080", "debug = false", "workers = 4"]
              ["host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30"]
          )
          ["  host = example.com", "- port = 8080", "+ port = 9090", "  debug = false", "  workers = 4", "+ timeout = 30"]
    , test "diff: two 1,000-line files within 2 s" $ do
        let (a, b) = splitAt 1000 (map (\s -> "item " ++ show (s `mod` 30)) (lcg 2000))
        _ <- evaluate (sum (map length (a ++ b)))
        diff <- within 2000 "diffLines on 1,000 x 1,000" $ do
          let d = diffLines a b
          _ <- evaluate (sum (map length d))
          pure d
        eqMsg "kept lines (the LCS length)" (length (filter ("  " `isPrefixOf`) diff)) 303
        eqMsg "diff length" (length diff) 1697
        eqMsg "first six lines" (take 6 diff) ["+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"]
        let side keep = [drop 2 line | line@(c : _) <- diff, c == keep || c == ' ']
        check (side '-' == a) "kept and removed lines don't rebuild a"
        check (side '+' == b) "kept and added lines don't rebuild b"
    ]
