module Solution (Sample (..), Event (..), toEvents, folded, hottest) where

import Data.List (intercalate, sortOn)
import qualified Data.Map.Strict as Map
import Data.Ord (Down (..))

data Sample = Sample {sampleTs :: Int, sampleStack :: [String]}
  deriving (Show, Eq)

data Event = Start Int String | End Int String
  deriving (Show, Eq)

-- | Each stack is compared with the one before it (the first with []), and
-- whatever is still open at the end is compared with [].
toEvents :: [Sample] -> [Event]
toEvents samples = concat (zipWith3 switchStack (map sampleTs samples) ([] : stacks) stacks) ++ closing
  where
    stacks = map sampleStack samples
    closing = case samples of
      [] -> []
      _ -> let Sample t stack = last samples in switchStack t stack []

-- | The events that turn the first stack into the second.
switchStack :: Int -> [String] -> [String] -> [Event]
switchStack t from to =
  [End t name | name <- reverse (drop common from)] ++ [Start t name | name <- drop common to]
  where
    common = length (takeWhile id (zipWith (==) from to))

folded :: [Sample] -> [String]
folded samples = [stack ++ " " ++ show n | (stack, n) <- Map.toAscList counts]
  where
    counts = Map.fromListWith (+) [(intercalate ";" stack, 1 :: Int) | Sample _ stack <- samples, not (null stack)]

hottest :: [Sample] -> Int -> [String]
hottest samples k = [name ++ " " ++ show total | (name, total) <- take k ranked]
  where
    selfTime =
      Map.fromListWith
        (+)
        [(last stack, next - t) | (Sample t stack, Sample next _) <- zip samples (drop 1 samples), not (null stack)]
    ranked = sortOn (\(name, total) -> (Down total, name)) (Map.toList selfTime)
