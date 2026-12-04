module Solution (bundles, orderings, splitPhrase) where

import Data.Array (listArray, (!))
import Data.List (isPrefixOf, sort)

bundles :: [Int] -> Int -> [[Int]]
bundles prices = go (sort prices)
  where
    -- Every bundle that uses the smallest price p starts with p, so listing
    -- those first, then the bundles without p, keeps lexicographic order.
    go _ 0 = [[]]
    go [] _ = []
    go ps@(p : rest) remaining
      | p > remaining = []
      | otherwise = map (p :) (go ps (remaining - p)) ++ go rest remaining

orderings :: [String] -> [[String]]
orderings = go . sort
  where
    go [] = [[]]
    go items = [item : rest | (item, others) <- picks items, rest <- go others]

-- | Each item paired with the other items, which keep their order.
picks :: [a] -> [(a, [a])]
picks [] = []
picks (x : xs) = (x, xs) : [(y, x : ys) | (y, ys) <- picks xs]

splitPhrase :: String -> [String] -> [String]
splitPhrase text dictionary = sort (map unwords (splits ! 0))
  where
    n = length text
    -- splits ! i holds every split of the text from position i on. The array
    -- is lazy, so each entry is computed once, the first time it is needed.
    -- A position with no split holds [], and asking for it again costs
    -- nothing.
    splits = listArray (0, n) [splitsOf i (drop i text) | i <- [0 .. n]]
    splitsOf _ [] = [[]]
    splitsOf i rest =
      [ word : more
      | word <- dictionary
      , word `isPrefixOf` rest
      , more <- splits ! (i + length word)
      ]
