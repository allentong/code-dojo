module Solution (Db, empty, set, get, delete, scan, scanPrefix, setWithTtl, backup, restore) where

import Data.List (isPrefixOf)
import Data.Map.Strict (Map)
import qualified Data.Map.Strict as Map
import Data.Maybe (isJust)

-- | A field lives while ts < expiresAt. Nothing means it never expires.
data Field = Field
  { value :: !String
  , expiresAt :: !(Maybe Int)
  }

-- | Key -> field name -> field.
type Records = Map String (Map String Field)

-- | The maps are persistent, so a backup can keep the records exactly as they
-- were. Later updates build new maps and never change it.
data Db = Db
  { records :: !Records
  , backups :: !(Map Int Records) -- backup time -> records at that time
  }

liveAt :: Int -> Field -> Bool
liveAt ts f = maybe True (ts <) (expiresAt f)

empty :: Db
empty = Db {records = Map.empty, backups = Map.empty}

-- Level 1

set :: Int -> String -> String -> String -> Db -> Db
set _ key field v = put key field (Field v Nothing)

get :: Int -> String -> String -> Db -> Maybe String
get ts key field db = value <$> live ts key field db

delete :: Int -> String -> String -> Db -> (Bool, Db)
delete ts key field db
  | isJust (live ts key field db) = (True, db {records = Map.update dropField key (records db)})
  | otherwise = (False, db)
  where
    -- Map.update removes the record when this returns Nothing.
    dropField fields =
      let rest = Map.delete field fields
       in if Map.null rest then Nothing else Just rest

-- Level 2

scan :: Int -> String -> Db -> [String]
scan ts key = scanPrefix ts key ""

scanPrefix :: Int -> String -> String -> Db -> [String]
scanPrefix ts key prefix db =
  [ name ++ "(" ++ value f ++ ")"
  | (name, f) <- Map.toAscList (Map.findWithDefault Map.empty key (records db))
  , prefix `isPrefixOf` name
  , liveAt ts f
  ]

-- Level 3

setWithTtl :: Int -> String -> String -> String -> Int -> Db -> Db
setWithTtl ts key field v ttl = put key field (Field v (Just (ts + ttl)))

-- Level 4

backup :: Int -> Db -> (Int, Db)
backup ts db = (Map.size withLiveField, db {backups = Map.insert ts (records db) (backups db)})
  where
    withLiveField = Map.filter (any (liveAt ts)) (records db)

restore :: Int -> Int -> Db -> Db
restore ts backupTs db = case Map.lookupLE backupTs (backups db) of
  Just (savedAt, snapshot) -> db {records = rebase savedAt ts snapshot}
  Nothing -> error "restore: no backup at or before this time"

-- Helpers

-- | Stores a field. Map.union prefers its left argument, so the new field
-- replaces an old one with the same name.
put :: String -> String -> Field -> Db -> Db
put key field f db = db {records = Map.insertWith Map.union key (Map.singleton field f) (records db)}

live :: Int -> String -> String -> Db -> Maybe Field
live ts key field db = do
  fields <- Map.lookup key (records db)
  f <- Map.lookup field fields
  if liveAt ts f then Just f else Nothing

-- | Keeps the fields that were live at backup time `from` and moves each
-- expiry by `to - from`, so a field keeps the lifetime it had left, counted
-- from the restore time `to`.
rebase :: Int -> Int -> Records -> Records
rebase from to = Map.filter (not . Map.null) . Map.map (Map.map move . Map.filter (liveAt from))
  where
    move f = f {expiresAt = (\e -> e - from + to) <$> expiresAt f}
