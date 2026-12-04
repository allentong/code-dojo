module Solution
  ( LogEntry (..)
  , mergeStreams
  , Tracker
  , emptyTracker
  , record
  , median
  , Driver (..)
  , kClosest
  ) where

import Data.List (foldl')
import qualified Data.Map.Strict as Map
import qualified Data.Set as Set

-- | One log line: when it happened (milliseconds since the epoch) and its text.
data LogEntry = LogEntry {timestampMs :: Int, message :: String}
  deriving (Eq, Show)

data Driver = Driver {driverId :: String, driverX :: Int, driverY :: Int}
  deriving (Eq, Show)

-- | The map holds the next entry of every stream that has one, keyed by
-- (timestamp, stream index). A stream has at most one key, so keys never
-- collide, and the smallest key is the entry that comes next.
mergeStreams :: [[LogEntry]] -> [LogEntry]
mergeStreams streams = go (Map.fromList (concat (zipWith headOf [0 ..] streams)))
  where
    headOf :: Int -> [LogEntry] -> [((Int, Int), (LogEntry, [LogEntry]))]
    headOf s (e : rest) = [((timestampMs e, s), (e, rest))]
    headOf _ [] = []

    go heads = case Map.minViewWithKey heads of
      Nothing -> []
      Just (((_, s), (e, rest)), others) ->
        e : go (foldr (uncurry Map.insert) others (headOf s rest))

-- | The smaller half of the values with its largest on top, and the larger
-- half with its smallest on top. A Set drops duplicates, so each value is
-- paired with its arrival number. `lower` has as many values as `upper`, or
-- one more.
data Tracker = Tracker
  { lower :: !(Set.Set (Int, Int))
  , upper :: !(Set.Set (Int, Int))
  , arrivals :: !Int
  }

emptyTracker :: Tracker
emptyTracker = Tracker Set.empty Set.empty 0

record :: Int -> Tracker -> Tracker
record ms (Tracker lo hi n) = rebalance (Tracker lo' hi' (n + 1))
  where
    goesLow = maybe True (\(top, _) -> ms <= top) (Set.lookupMax lo)
    (lo', hi')
      | goesLow = (Set.insert (ms, n) lo, hi)
      | otherwise = (lo, Set.insert (ms, n) hi)

rebalance :: Tracker -> Tracker
rebalance t@(Tracker lo hi n)
  | Set.size lo > Set.size hi + 1 = let (top, lo') = Set.deleteFindMax lo in Tracker lo' (Set.insert top hi) n
  | Set.size hi > Set.size lo = let (bottom, hi') = Set.deleteFindMin hi in Tracker (Set.insert bottom lo) hi' n
  | otherwise = t

-- | Only called after at least one record, so `lower` is never empty.
median :: Tracker -> Double
median (Tracker lo hi _)
  | Set.size lo > Set.size hi = low
  | otherwise = (low + fromIntegral (fst (Set.findMin hi))) / 2
  where
    low = fromIntegral (fst (Set.findMax lo))

-- | Keeps the best k (distance, id) pairs in a Set used as a max-heap: when it
-- grows past k, the largest pair is the one to drop. Ids are unique.
kClosest :: [Driver] -> Int -> Int -> Int -> [String]
kClosest drivers x y k = map snd (Set.toAscList (foldl' keep Set.empty drivers))
  where
    keep best d =
      let best' = Set.insert (distance d, driverId d) best
       in if Set.size best' > k then Set.deleteMax best' else best'
    distance (Driver _ dx dy) = (dx - x) ^ (2 :: Int) + (dy - y) ^ (2 :: Int)
