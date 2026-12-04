module Solution (LRU, empty, lookup, insert, size) where

import Prelude hiding (lookup)

-- | A cache with a fixed capacity that evicts the least recently used key.
data LRU k v = LRU -- TODO: replace with your representation

-- | An empty cache that holds at most this many entries (at least 1).
empty :: Int -> LRU k v
empty = error "TODO: implement empty"

-- | The value for a key, and the cache with that key marked as most recently
-- used. A missing key leaves the cache as it was.
lookup :: Ord k => k -> LRU k v -> (Maybe v, LRU k v)
lookup = error "TODO: implement lookup"

-- | Inserts or updates a key and marks it as most recently used. Evicts the
-- least recently used key when the cache grows past its capacity.
insert :: Ord k => k -> v -> LRU k v -> LRU k v
insert = error "TODO: implement insert"

-- | How many entries the cache holds.
size :: LRU k v -> Int
size = error "TODO: implement size"
