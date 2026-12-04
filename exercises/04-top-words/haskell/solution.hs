module Solution (topWords) where

import Data.Char (isAsciiLower, isAsciiUpper, toLower)
import Data.List (sortOn)
import qualified Data.Map.Strict as Map
import Data.Ord (Down (..))

topWords :: Int -> String -> [(String, Int)]
topWords k text = take k (sortOn rank (Map.toList counts))
  where
    counts = Map.fromListWith (+) [(w, 1) | w <- asciiWords text]
    rank (w, n) = (Down n, w)

-- | Runs of ASCII letters, lowercased. Every other character separates words.
asciiWords :: String -> [String]
asciiWords = words . map (\c -> if isAsciiLetter c then toLower c else ' ')
  where
    isAsciiLetter c = isAsciiLower c || isAsciiUpper c
