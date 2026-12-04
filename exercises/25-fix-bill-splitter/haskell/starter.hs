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
  | otherwise = Right shares
  where
    weightSum = sum weights
    base = [floor (fromIntegral totalCents * (fromIntegral w / fromIntegral weightSum :: Double)) | w <- weights]
    remainders = [(totalCents * w) `rem` weightSum | w <- weights]
    leftover = totalCents - sum base
    order = map snd (sortOn (\(r, i) -> (Down r, Down i)) (zip remainders [0 :: Int ..]))
    bumped = IntSet.fromList [i | (i, _) <- zip [0 ..] (take leftover order)]
    shares = [if IntSet.member i bumped then b + 1 else b | (i, b) <- zip [0 ..] base]

-- | Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05".
formatCents :: Int -> String
formatCents cents = sign ++ "$" ++ grouped ++ "." ++ show rest
  where
    sign = if cents < 0 then "-" else ""
    (dollars, rest) = abs cents `divMod` 100
    grouped = reverse (intercalate "," (chunks (reverse (show dollars))))
    chunks ds = case splitAt 3 ds of
      (chunk, []) -> [chunk]
      (chunk, more) -> chunk : chunks more
