module Main (main) where

import Control.Exception (evaluate)
import Dojo
import Solution

-- | A random walk over call stacks: each sample pops 0 to 2 frames and pushes
-- 0 to 2. The stack is kept innermost first while walking.
bigProfile :: Int -> [Sample]
bigProfile = go 1 ["main"] 0
  where
    go :: Int -> [String] -> Int -> Int -> [Sample]
    go _ _ _ 0 = []
    go s0 rev ts n =
      let s1 = next s0
          popped = pop (s1 `mod` 3) rev
          s2 = next s1
          (pushed, s3) = push (s2 `mod` 3) popped s2
          s4 = next s3
          ts' = ts + 1 + s4 `mod` 20
       in Sample ts' (reverse pushed) : go s4 pushed ts' (n - 1)
    next s = s * 48271 `mod` 2147483647
    pop k rev
      | k > 0 && length rev > 1 = pop (k - 1) (tail rev)
      | otherwise = rev
    push k rev s
      | k > 0 && length rev < 12 = let s' = next s in push (k - 1) (("fn" ++ show (s' `mod` 50)) : rev) s'
      | otherwise = (rev, s)

main :: IO ()
main =
  runTests
    [ test "L1 no samples give no events" $ eq (toEvents []) []
    , test "L1 one sample starts and ends its frames" $
        eq (toEvents [Sample 5 ["main", "a"]]) [Start 5 "main", Start 5 "a", End 5 "a", End 5 "main"]
    , test "L1 a deeper call starts only the new frame" $
        eq
          (toEvents [Sample 0 ["main"], Sample 5 ["main", "a"], Sample 9 ["main"]])
          [Start 0 "main", Start 5 "a", End 9 "a", End 9 "main"]
    , test "L1 a sibling call ends one frame and starts the other" $
        eq
          (toEvents [Sample 0 ["main", "a"], Sample 4 ["main", "b"]])
          [Start 0 "main", Start 0 "a", End 4 "a", Start 4 "b", End 4 "b", End 4 "main"]
    , test "L1 ends go innermost first, starts outermost first" $
        eq
          (toEvents [Sample 1 ["main", "a", "b", "c"], Sample 2 ["main", "x", "y"]])
          [ Start 1 "main", Start 1 "a", Start 1 "b", Start 1 "c"
          , End 2 "c", End 2 "b", End 2 "a", Start 2 "x", Start 2 "y"
          , End 2 "y", End 2 "x", End 2 "main"
          ]
    , test "L1 matching stops at the first different frame" $
        eq
          (toEvents [Sample 0 ["main", "a", "c"], Sample 3 ["main", "b", "c"]])
          [ Start 0 "main", Start 0 "a", Start 0 "c"
          , End 3 "c", End 3 "a", Start 3 "b", Start 3 "c"
          , End 3 "c", End 3 "b", End 3 "main"
          ]
    , test "L1 the same name at another depth is a new frame" $
        eq
          (toEvents [Sample 0 ["main", "a"], Sample 1 ["a"]])
          [Start 0 "main", Start 0 "a", End 1 "a", End 1 "main", Start 1 "a", End 1 "a"]
    , test "L1 recursion makes separate frames" $
        eq
          (toEvents [Sample 0 ["main", "f"], Sample 2 ["main", "f", "f"], Sample 4 ["main", "f", "f", "f"], Sample 6 ["main", "f"]])
          [ Start 0 "main", Start 0 "f", Start 2 "f", Start 4 "f"
          , End 6 "f", End 6 "f", End 6 "f", End 6 "main"
          ]
    , test "L1 an empty stack ends every frame" $
        eq
          (toEvents [Sample 0 ["main", "a"], Sample 3 [], Sample 7 ["main"]])
          [Start 0 "main", Start 0 "a", End 3 "a", End 3 "main", Start 7 "main", End 7 "main"]
    , test "L1 an unchanged stack adds no events" $
        eq (toEvents [Sample 0 ["main"], Sample 1 ["main"], Sample 2 ["main"]]) [Start 0 "main", End 2 "main"]
    , test "L1 a profile that ends idle has nothing left to end" $
        eq (toEvents [Sample 0 ["main"], Sample 5 []]) [Start 0 "main", End 5 "main"]
    , test "L2 no samples give no lines" $ eq (folded []) []
    , test "L2 counts samples with exactly the same stack" $
        eq
          (folded [Sample 0 ["main", "a"], Sample 1 ["main"], Sample 2 ["main", "a"], Sample 3 ["main", "a", "b"]])
          ["main 1", "main;a 2", "main;a;b 1"]
    , test "L2 lines are sorted by stack text" $
        eq
          (folded [Sample 0 ["main", "parse"], Sample 1 ["main", "eval"], Sample 2 ["main"], Sample 3 ["main", "eval", "add"]])
          ["main 1", "main;eval 1", "main;eval;add 1", "main;parse 1"]
    , test "L2 sorting uses character codes" $
        eq
          (folded [Sample 0 ["main", "zip"], Sample 1 ["main", "Zip"], Sample 2 ["main", "_init"]])
          ["main;Zip 1", "main;_init 1", "main;zip 1"]
    , test "L2 empty stacks are left out" $ do
        eq (folded [Sample 0 [], Sample 1 ["main"], Sample 2 []]) ["main 1"]
        eq (folded [Sample 0 [], Sample 1 []]) []
    , test "L2 the order of frames matters" $
        eq
          (folded [Sample 0 ["main", "a", "b"], Sample 1 ["main", "b", "a"], Sample 2 ["main", "a", "b"]])
          ["main;a;b 2", "main;b;a 1"]
    , test "L2 recursive frames are all kept" $
        eq
          (folded [Sample 0 ["main", "f", "f"], Sample 1 ["main", "f"], Sample 2 ["main", "f", "f"]])
          ["main;f 1", "main;f;f 2"]
    , test "L3 no samples give no lines" $ eq (hottest [] 3) []
    , test "L3 a sample's time goes to its innermost frame" $
        eq
          (hottest [Sample 0 ["main", "a"], Sample 10 ["main", "b"], Sample 15 ["main", "a"], Sample 40 ["main"]] 5)
          ["a 35", "b 5"]
    , test "L3 the last sample lasts zero" $
        eq (hottest [Sample 0 ["main"], Sample 7 ["main", "z"]] 5) ["main 7"]
    , test "L3 callers get only their own samples" $
        eq
          (hottest [Sample 0 ["main", "a", "b"], Sample 10 ["main", "a"], Sample 30 ["main"], Sample 31 ["main"]] 5)
          ["a 20", "b 10", "main 1"]
    , test "L3 ties go to the name that sorts first" $
        eq
          (hottest [Sample 0 ["main", "b"], Sample 10 ["main", "a"], Sample 20 ["main", "c"], Sample 25 ["main"]] 5)
          ["a 10", "b 10", "c 5"]
    , test "L3 at most k lines" $ do
        let samples = [Sample 0 ["main", "b"], Sample 10 ["main", "a"], Sample 20 ["main", "c"], Sample 25 ["main"]]
        eqMsg "k = 2" (hottest samples 2) ["a 10", "b 10"]
        eqMsg "k = 0" (hottest samples 0) []
        eqMsg "k = 100" (hottest samples 100) ["a 10", "b 10", "c 5"]
    , test "L3 idle samples count for nobody" $
        eq (hottest [Sample 0 [], Sample 100 ["main"], Sample 130 [], Sample 1000 ["main"]] 5) ["main 30"]
    , test "L3 recursion counts each sample once" $
        eq (hottest [Sample 0 ["main", "f", "f"], Sample 4 ["main", "f"], Sample 10 ["main"]] 5) ["f 10"]
    , test "L3 totals can pass 2^31" $
        eq
          (hottest [Sample 0 ["main", "load"], Sample 3000000000 ["main", "load"], Sample 6000000000 ["main"]] 5)
          ["load 6000000000"]
    , test "100,000 samples through all three levels within 2 seconds" $ do
        let samples = bigProfile 100000
        lastTs <- evaluate (sum (map (sum . map length . sampleStack) samples) `seq` sampleTs (last samples))
        within 2000 "toEvents, folded and hottest" $ do
          let events = toEvents samples
              foldedLines = folded samples
          eqMsg "number of events" (length events) 186764
          eqMsg "last event" (last events) (End lastTs "main")
          eqMsg "number of folded lines" (length foldedLines) 63917
          eqMsg "first and last folded lines" (head foldedLines, last foldedLines) ("main 3692", "main;fn9;fn9;fn5 1")
          eqMsg "top 3" (hottest samples 3) ["main 39026", "fn29 21312", "fn14 21211"]
    ]
