module Solution (LRU, empty, lookup, insert, size) where

import qualified Data.IntMap.Strict as IntMap
import qualified Data.Map.Strict as Map
import Prelude hiding (lookup)

-- Every use stamps the key with the next tick. The smallest tick in `byTick`
-- is the least recently used key.
data LRU k v = LRU
  { capacity :: !Int
  , clock :: !Int
  , entries :: !(Map.Map k (Int, v)) -- key -> (tick of last use, value)
  , byTick :: !(IntMap.IntMap k) -- tick of last use -> key
  }

empty :: Int -> LRU k v
empty cap = LRU {capacity = cap, clock = 0, entries = Map.empty, byTick = IntMap.empty}

lookup :: Ord k => k -> LRU k v -> (Maybe v, LRU k v)
lookup key cache = case Map.lookup key (entries cache) of
  Nothing -> (Nothing, cache)
  Just (_, value) -> (Just value, touch key value cache)

insert :: Ord k => k -> v -> LRU k v -> LRU k v
insert key value cache
  | size cache' > capacity cache' = evictOldest cache'
  | otherwise = cache'
  where
    cache' = touch key value cache

size :: LRU k v -> Int
size = Map.size . entries

-- | Stores the value under a fresh tick and drops the key's previous tick.
touch :: Ord k => k -> v -> LRU k v -> LRU k v
touch key value (LRU cap now es ticks) =
  LRU cap (now + 1) (Map.insert key (now, value) es) (IntMap.insert now key ticks')
  where
    ticks' = maybe ticks (\(old, _) -> IntMap.delete old ticks) (Map.lookup key es)

evictOldest :: Ord k => LRU k v -> LRU k v
evictOldest cache = case IntMap.minView (byTick cache) of
  Nothing -> cache
  Just (oldest, rest) -> cache {entries = Map.delete oldest (entries cache), byTick = rest}
