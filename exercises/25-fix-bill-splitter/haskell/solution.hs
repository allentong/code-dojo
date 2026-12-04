module Solution (SplitError (..), split, formatCents) where

import Data.List (intercalate, sortOn)
import Data.Ord (Down (..))
import qualified Data.IntSet as IntSet

-- | Every weight is 0, or there are no weights.
data SplitError = NoWeight
  deriving (Show, Eq)

-- | Splits totalCents in proportion to weights with the largest remainder method.
split :: Int -> [Int] -> Either SplitError [Int]
split totalCents weights
  | weightSum == 0 = Left NoWeight
  | otherwise = Right (map sign shares)
  where
    weightSum = sum weights
    total = abs totalCents
    (base, remainders) = unzip [(total * w) `divMod` weightSum | w <- weights]
    leftover = total - sum base
    order = map snd (sortOn (\(r, i) -> (Down r, i)) (zip remainders [0 ..]))
    bumped = IntSet.fromList (take leftover order)
    shares = [if IntSet.member i bumped then b + 1 else b | (i, b) <- zip [0 ..] base]
    sign = if totalCents < 0 then negate else id

-- | Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05".
formatCents :: Int -> String
formatCents cents = sign ++ "$" ++ grouped ++ "." ++ pad (show rest)
  where
    sign = if cents < 0 then "-" else ""
    (dollars, rest) = abs cents `divMod` 100
    grouped = reverse (intercalate "," (chunks (reverse (show dollars))))
    chunks ds = case splitAt 3 ds of
      (chunk, []) -> [chunk]
      (chunk, more) -> chunk : chunks more
    pad s = replicate (2 - length s) '0' ++ s
