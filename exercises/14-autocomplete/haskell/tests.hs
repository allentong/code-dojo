{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Exception (evaluate)
import Data.Array (Array, listArray, (!))
import Data.Char (chr, ord)
import Data.List (foldl')
import Dojo
import Solution

withWords :: [(String, Int)] -> Autocomplete
withWords = foldl' (\ac (word, s) -> add word s ac) empty

-- | Just the Bool from remove.
removes :: String -> Autocomplete -> Bool
removes word = fst . remove word

-- | Just the autocomplete after remove.
without :: String -> Autocomplete -> Autocomplete
without word = snd . remove word

-- | The seeded pseudo-random generator: each state gives the next.
next :: Int -> Int
next s = s * 48271 `mod` 2147483647

letterOf :: Int -> Char
letterOf s = chr (ord 'a' + s `mod` 26)

-- | n seeded words of 4 to 8 letters with scores 0 to 999, and the state after them.
generate :: Int -> Int -> ([(String, Int)], Int)
generate n seed = go n seed []
  where
    go :: Int -> Int -> [(String, Int)] -> ([(String, Int)], Int)
    go 0 !s acc = (reverse acc, s)
    go i !s acc =
      let s1 = next s
          (word, s2) = letters (4 + s1 `mod` 5) s1
          s3 = next s2
       in length word `seq` go (i - 1) s3 ((word, s3 `mod` 1000) : acc)
    letters :: Int -> Int -> (String, Int)
    letters 0 s = ([], s)
    letters k s = let s' = next s; (rest, s'') = letters (k - 1) s' in (letterOf s' : rest, s'')

-- | The timed calls: (removed, returned, hash, counted) and the autocomplete after them.
workload :: Array Int String -> Int -> Autocomplete -> ((Int, Int, Int, Int), Autocomplete)
workload ws seed ac0 = ((removed, returned, hash, counted), ac1)
  where
    (removed, ac1) = foldl' removeOne (0, ac0) [0 .. 9999]
    removeOne (!n, !ac) i = case remove (ws ! (i * 10)) ac of
      (True, ac') -> (n + 1, ac')
      (False, ac') -> (n, ac')
    (returned, hash, seed') = completions 0 seed 0 0
    completions :: Int -> Int -> Int -> Int -> (Int, Int, Int)
    completions i !s !ret !h
      | i == 10000 = (ret, h, s)
      | otherwise = completions (i + 1) s2 (ret + length result) (foldl' hashWord h result)
      where
        s1 = next s
        s2 = next s1
        prefix = take (if i `mod` 4 == 0 then 2 else 3) (ws ! (s1 `mod` 100000))
        result = complete prefix (1 + s2 `mod` 10) ac1
    hashWord h word = (foldl' (\acc c -> (acc * 31 + ord c) `mod` 1000000007) h word * 31 + 1) `mod` 1000000007
    counted = counts 0 seed' 0
    counts :: Int -> Int -> Int -> Int
    counts i !s !total
      | i == 10000 = total
      | even i = counts (i + 1) s (total + countPrefix "" ac1)
      | otherwise = let s' = next s in counts (i + 1) s' (total + countPrefix [letterOf s'] ac1)

main :: IO ()
main =
  runTests
    [ test "a new autocomplete is empty" $ do
        eqMsg "countPrefix \"\"" (countPrefix "" empty) 0
        eqMsg "countPrefix \"a\"" (countPrefix "a" empty) 0
        eqMsg "complete \"\" 5" (complete "" 5 empty) []
        eqMsg "complete \"a\" 5" (complete "a" 5 empty) []
        eqMsg "remove \"ada\"" (removes "ada" empty) False
    , test "countPrefix counts words under a prefix" $ do
        let ac = withWords [("ada", 5), ("adam", 3), ("grace", 9), ("linus", 4)]
        eqMsg "\"\"" (countPrefix "" ac) 4
        eqMsg "\"a\"" (countPrefix "a" ac) 2
        eqMsg "\"ada\"" (countPrefix "ada" ac) 2
        eqMsg "\"adam\"" (countPrefix "adam" ac) 1
        eqMsg "\"adamant\"" (countPrefix "adamant" ac) 0
        eqMsg "\"grace\"" (countPrefix "grace" ac) 1
        eqMsg "\"x\"" (countPrefix "x" ac) 0
    , test "complete orders by score, highest first" $ do
        let ac = withWords [("linus", 4), ("lin", 7), ("linda", 9), ("lisa", 1), ("grace", 8)]
        eqMsg "\"li\"" (complete "li" 10 ac) ["linda", "lin", "linus", "lisa"]
        eqMsg "\"lin\"" (complete "lin" 10 ac) ["linda", "lin", "linus"]
        eqMsg "\"\"" (complete "" 2 ac) ["linda", "grace"]
    , test "ties are broken alphabetically" $ do
        let ac = withWords [("bob", 5), ("bea", 5), ("ben", 5), ("bo", 6), ("bill", 5), ("cart", 2), ("car", 2), ("care", 2)]
        eqMsg "\"b\"" (complete "b" 10 ac) ["bo", "bea", "ben", "bill", "bob"]
        eqMsg "\"b\", k = 3" (complete "b" 3 ac) ["bo", "bea", "ben"]
        eqMsg "\"car\"" (complete "car" 3 ac) ["car", "care", "cart"]
    , test "complete returns at most k words" $ do
        let ac = withWords [("pizza", 1), ("pasta", 2), ("pho", 3), ("poke", 4)]
        eqMsg "k = 2" (complete "p" 2 ac) ["poke", "pho"]
        eqMsg "k = 0" (complete "p" 0 ac) []
        eqMsg "k = 10" (complete "p" 10 ac) ["poke", "pho", "pasta", "pizza"]
    , test "a prefix can itself be a word" $ do
        let ac = withWords [("ada", 1), ("adam", 2), ("adams", 3)]
        eqMsg "\"ada\"" (complete "ada" 5 ac) ["adams", "adam", "ada"]
        eqMsg "\"adam\"" (complete "adam" 5 ac) ["adams", "adam"]
        eqMsg "countPrefix \"adam\"" (countPrefix "adam" ac) 2
    , test "adding an existing word replaces its score" $ do
        let ac = withWords [("pizza", 1), ("pasta", 2), ("pizza", 10)]
        eqMsg "after raising pizza" (complete "p" 5 ac) ["pizza", "pasta"]
        eqMsg "countPrefix \"p\"" (countPrefix "p" ac) 2
        let ac' = add "pizza" 0 ac
        eqMsg "after lowering pizza" (complete "p" 5 ac') ["pasta", "pizza"]
        eqMsg "countPrefix \"\"" (countPrefix "" ac') 2
    , test "remove deletes a word" $ do
        let ac = withWords [("pizza", 1), ("pasta", 2), ("noodles", 3)]
            (ok, ac') = remove "pasta" ac
        eqMsg "remove \"pasta\"" ok True
        eqMsg "countPrefix \"p\"" (countPrefix "p" ac') 1
        eqMsg "countPrefix \"\"" (countPrefix "" ac') 2
        eqMsg "complete \"p\" 5" (complete "p" 5 ac') ["pizza"]
        eqMsg "remove \"pasta\" again" (removes "pasta" ac') False
    , test "remove returns false for missing words and bare prefixes" $ do
        let ac = withWords [("noodles", 3)]
        eqMsg "\"noodle\"" (removes "noodle" ac) False
        eqMsg "\"n\"" (removes "n" ac) False
        eqMsg "\"noodless\"" (removes "noodless" ac) False
        eqMsg "\"ramen\"" (removes "ramen" ac) False
        let ac' = without "ramen" (without "noodless" (without "n" (without "noodle" ac)))
        eqMsg "countPrefix \"\"" (countPrefix "" ac') 1
        eqMsg "complete \"n\" 5" (complete "n" 5 ac') ["noodles"]
    , test "removing a word keeps longer and shorter words" $ do
        let ac = withWords [("car", 1), ("cart", 2), ("carton", 3)]
            (ok1, ac1) = remove "cart" ac
        eqMsg "remove \"cart\"" ok1 True
        eqMsg "complete \"car\" 5" (complete "car" 5 ac1) ["carton", "car"]
        eqMsg "countPrefix \"cart\"" (countPrefix "cart" ac1) 1
        let (ok2, ac2) = remove "carton" ac1
        eqMsg "remove \"carton\"" ok2 True
        eqMsg "complete \"car\" 5 after removing carton" (complete "car" 5 ac2) ["car"]
        eqMsg "countPrefix \"cart\" after removing carton" (countPrefix "cart" ac2) 0
        let (ok3, ac3) = remove "car" ac2
        eqMsg "remove \"car\"" ok3 True
        eqMsg "countPrefix \"\" at the end" (countPrefix "" ac3) 0
        eqMsg "complete \"\" 5 at the end" (complete "" 5 ac3) []
    , test "a removed word can be added again" $ do
        let (ok, ac) = remove "ramen" (withWords [("ramen", 5), ("udon", 4)])
            ac' = add "ramen" 2 ac
        eqMsg "remove \"ramen\"" ok True
        eqMsg "countPrefix \"ramen\"" (countPrefix "ramen" ac') 1
        eqMsg "complete \"\" 5" (complete "" 5 ac') ["udon", "ramen"]
    , test "no match gives an empty list" $ do
        let ac = withWords [("grace", 1)]
        eqMsg "\"gracey\"" (complete "gracey" 3 ac) []
        eqMsg "\"x\"" (complete "x" 3 ac) []
        eqMsg "countPrefix \"gracey\"" (countPrefix "gracey" ac) 0
        eqMsg "countPrefix \"gx\"" (countPrefix "gx" ac) 0
    , test "scores can be zero or negative" $ do
        let ac = withWords [("ada", -5), ("alan", 0), ("ann", -1)]
            (ok, ac') = remove "alan" ac
        eqMsg "before remove" (complete "a" 5 ac) ["alan", "ann", "ada"]
        eqMsg "remove \"alan\"" ok True
        eqMsg "after remove" (complete "a" 5 ac') ["ann", "ada"]
        eqMsg "countPrefix \"a\"" (countPrefix "a" ac') 2
    , test "100,000 words, then 30,000 calls within 1 second" $ do
        let (entries, seed) = generate 100000 1
            ws = listArray (0, 99999) (map fst entries)
        ac0 <- evaluate (withWords entries)
        _ <- evaluate (countPrefix "" ac0 + seed)
        (r, ac1) <- within 1000 "10,000 each of remove, complete and countPrefix" $ do
          let (r@(a, b, c, d), ac1) = workload ws seed ac0
          _ <- evaluate (a + b + c + d)
          pure (r, ac1)
        eqMsg "removed, returned, hash of the completions, counted" r (9996, 45560, 233007502, 465128760)
        eqMsg "complete \"ab\" 5 at the end" (complete "ab" 5 ac1) ["abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"]
    ]
