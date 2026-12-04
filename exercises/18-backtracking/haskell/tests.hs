module Main (main) where

import Dojo
import Solution

checkStrictlyIncreasing :: (Ord a, Show a) => [[a]] -> IO ()
checkStrictlyIncreasing lists =
  mapM_
    (\(i, (a, b)) -> check (a < b) ("entries " ++ show i ++ " and " ++ show (i + 1) ++ " are out of order or repeated"))
    (zip [0 :: Int ..] (zip lists (drop 1 lists)))

main :: IO ()
main =
  runTests
    [ test "bundles: budget 0 is one empty bundle" $ eq (bundles [3, 5] 0) [[]]
    , test "bundles: nothing fits" $ do
        eqMsg "odd budget, even prices" (bundles [4, 6] 5) []
        eqMsg "every price is above the budget" (bundles [7] 3) []
    , test "bundles: a single price" $ eq (bundles [3] 9) [[3, 3, 3]]
    , test "bundles: the classic example" $ eq (bundles [2, 3, 6, 7] 7) [[2, 2, 3], [7]]
    , test "bundles: prices in any order" $ eq (bundles [5, 2, 3] 8) [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
    , test "bundles: lexicographic order" $ eq (bundles [1, 2, 3] 4) [[1, 1, 1, 1], [1, 1, 2], [1, 3], [2, 2]]
    , test "bundles: a bigger menu" $ do
        let got = bundles [2, 3, 5, 7] 40
        eqMsg "number of bundles" (length got) 90
        eqMsg "first bundle" (head got) (replicate 20 2)
        eqMsg "last bundle" (last got) [5, 7, 7, 7, 7, 7]
        mapM_
          ( \bundle -> do
              eqMsg ("total of " ++ show bundle) (sum bundle) 40
              check (and (zipWith (<=) bundle (drop 1 bundle))) (show bundle ++ " is not ascending")
          )
          got
        checkStrictlyIncreasing got
    , test "orderings: no items" $ eq (orderings []) [[]]
    , test "orderings: one item" $ eq (orderings ["pizza"]) [["pizza"]]
    , test "orderings: three items in lexicographic order" $
        eq
          (orderings ["pizza", "noodles", "curry"])
          [ ["curry", "noodles", "pizza"]
          , ["curry", "pizza", "noodles"]
          , ["noodles", "curry", "pizza"]
          , ["noodles", "pizza", "curry"]
          , ["pizza", "curry", "noodles"]
          , ["pizza", "noodles", "curry"]
          ]
    , test "orderings: items that are prefixes of each other" $
        eq
          (orderings ["ab", "a", "b"])
          [ ["a", "ab", "b"]
          , ["a", "b", "ab"]
          , ["ab", "a", "b"]
          , ["ab", "b", "a"]
          , ["b", "a", "ab"]
          , ["b", "ab", "a"]
          ]
    , test "orderings: seven items" $ do
        let got = orderings ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"]
        eqMsg "number of orderings" (length got) 5040
        eqMsg "first" (head got) ["dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"]
        eqMsg "last" (last got) ["tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"]
        checkStrictlyIncreasing got
    , test "split: a single word" $ eq (splitPhrase "pizza" ["pizza", "pie"]) ["pizza"]
    , test "split: two ways" $
        eq (splitPhrase "catsanddog" ["cat", "cats", "and", "sand", "dog"]) ["cat sand dog", "cats and dog"]
    , test "split: results are sorted" $
        eq
          (splitPhrase "pineapplepenapple" ["apple", "pen", "applepen", "pine", "pineapple"])
          ["pine apple pen apple", "pine applepen apple", "pineapple pen apple"]
    , test "split: words can repeat" $ do
        eq (splitPhrase "noodlesnoodles" ["noodles"]) ["noodles noodles"]
        eq (splitPhrase "aaaa" ["a", "aa"]) ["a a a a", "a a aa", "a aa a", "aa a a", "aa aa"]
    , test "split: no way to split" $ do
        eq (splitPhrase "catsandog" ["cat", "cats", "and", "sand", "dog"]) []
        eqMsg "empty dictionary" (splitPhrase "pizza" []) []
    , test "split: 10,946 ways" $ do
        let got = splitPhrase (replicate 20 'a') ["a", "aa"]
        eqMsg "number of splits" (length got) 10946
        eqMsg "first" (head got) (unwords (replicate 20 "a"))
        eqMsg "last" (last got) (unwords (replicate 10 "aa"))
    , test "split: 40 a's and a b, no answer, within 1 s" $
        within 1000 "splitting 40 a's and a b" $
          eq (splitPhrase (replicate 40 'a' ++ "b") ["a", "aa", "aaa", "aaaa"]) []
    ]
